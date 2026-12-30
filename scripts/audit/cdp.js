/* A minimal Chrome DevTools Protocol client over the WebSocket that Edge
   exposes with --remote-debugging-port. No dependencies: the only thing
   needed from a WebSocket here is a text frame in each direction, and
   pulling in `ws` for that is a dependency in a repo that has none for
   tooling. Audit tooling only. */
const http = require('http');
const net = require('net');
const crypto = require('crypto');

const getJSON = (url) =>
  new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });

class Socket {
  constructor(sock) {
    this.sock = sock;
    this.buf = Buffer.alloc(0);
    /** Payload of a message still arriving in fragments. */
    this.frags = Buffer.alloc(0);
    this.onmessage = () => {};
    sock.on('data', (chunk) => {
      this.buf = Buffer.concat([this.buf, chunk]);
      this.drain();
    });
  }

  /* Frame assembly, done properly.
     The first version of this ignored both the opcode and the FIN bit and
     simply JSON.parsed every payload it saw. That works right up until the
     browser fragments a large message — a big Runtime.evaluate result — at
     which point each fragment is invalid JSON on its own, both halves were
     silently dropped, and the pending request timed out. Which is exactly
     what the audit kept doing, intermittently and only on the long runs. */
  drain() {
    for (;;) {
      if (this.buf.length < 2) return;
      const fin = (this.buf[0] & 0x80) !== 0;
      const opcode = this.buf[0] & 0x0f;
      const len0 = this.buf[1] & 0x7f;
      let offset = 2;
      let len = len0;
      if (len0 === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (len0 === 127) {
        if (this.buf.length < 10) return;
        len = Number(this.buf.readBigUInt64BE(2));
        offset = 10;
      }
      if (this.buf.length < offset + len) return;

      const payload = this.buf.subarray(offset, offset + len);
      this.buf = this.buf.subarray(offset + len);

      // 0x8 close, 0x9 ping, 0xA pong — never message content.
      if (opcode === 0x8 || opcode === 0x9 || opcode === 0xa) continue;

      // 0x0 is a continuation of the message already in progress.
      this.frags = opcode === 0x0 ? Buffer.concat([this.frags, payload]) : payload;
      if (!fin) continue;

      const text = this.frags.toString('utf8');
      this.frags = Buffer.alloc(0);
      try {
        this.onmessage(JSON.parse(text));
      } catch {
        /* not a JSON message; nothing here sends any other kind */
      }
    }
  }

  send(text) {
    const payload = Buffer.from(text, 'utf8');
    const mask = crypto.randomBytes(4);
    let header;
    if (payload.length < 126) {
      header = Buffer.from([0x81, 0x80 | payload.length]);
    } else if (payload.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x81;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(payload.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(payload.length), 2);
    }
    const masked = Buffer.alloc(payload.length);
    for (let i = 0; i < payload.length; i += 1) masked[i] = payload[i] ^ mask[i % 4];
    this.sock.write(Buffer.concat([header, mask, masked]));
  }

  close() {
    try {
      this.sock.destroy();
    } catch {
      /* already gone */
    }
  }
}

const connect = (wsUrl) =>
  new Promise((resolve, reject) => {
    const u = new URL(wsUrl);
    const key = crypto.randomBytes(16).toString('base64');
    const sock = net.connect(Number(u.port), u.hostname, () => {
      sock.write(
        `GET ${u.pathname}${u.search} HTTP/1.1\r\n` +
          `Host: ${u.host}\r\n` +
          'Upgrade: websocket\r\nConnection: Upgrade\r\n' +
          `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
      );
    });
    let handshake = Buffer.alloc(0);
    const onData = (chunk) => {
      handshake = Buffer.concat([handshake, chunk]);
      const end = handshake.indexOf('\r\n\r\n');
      if (end === -1) return;
      sock.removeListener('data', onData);
      const rest = handshake.subarray(end + 4);
      const ws = new Socket(sock);
      if (rest.length) {
        ws.buf = rest;
        process.nextTick(() => ws.drain());
      }
      resolve(ws);
    };
    sock.on('data', onData);
    sock.on('error', reject);
  });

/** A CDP session against the first page target. */
const attach = async (port) => {
  let targets = [];
  for (let i = 0; i < 60; i += 1) {
    try {
      targets = await getJSON(`http://127.0.0.1:${port}/json/list`);
      if (targets.some((t) => t.type === 'page' && t.webSocketDebuggerUrl)) break;
    } catch {
      /* browser still starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!page) throw new Error('no page target');

  const ws = await connect(page.webSocketDebuggerUrl);
  let nextId = 1;
  const pending = new Map();
  const listeners = [];

  ws.onmessage = (msg) => {
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
      return;
    }
    for (const fn of listeners) fn(msg);
  };

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          reject(new Error(`timeout: ${method}`));
        }
      }, 120000);
    });

  return {
    send,
    on: (fn) => listeners.push(fn),
    close: () => ws.close(),
    /** Evaluate an expression and return its JSON value. */
    async eval(expression, awaitPromise = true) {
      const res = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise,
      });
      if (res.exceptionDetails) {
        throw new Error(
          res.exceptionDetails.exception?.description || JSON.stringify(res.exceptionDetails)
        );
      }
      return res.result.value;
    },
  };
};

module.exports = { attach, getJSON };
