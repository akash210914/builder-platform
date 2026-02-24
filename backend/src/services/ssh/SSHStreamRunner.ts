import { Client, ClientChannel } from 'ssh2';
import { EventEmitter } from 'events';

export interface SSHStream extends EventEmitter {
  kill(): void;
}

export class SSHStreamRunner {
  static spawn(client: Client, command: string): Promise<SSHStream> {
    return new Promise((resolve, reject) => {
      client.exec(command, (err, channel: ClientChannel) => {
        if (err) {
          reject(err);
          return;
        }

        const emitter = new EventEmitter() as SSHStream;
        let buffer = '';

        emitter.kill = () => {
          try {
            channel.signal('TERM');
            channel.close();
          } catch {
            // ignore cleanup errors
          }
        };

        channel.on('data', (data: Buffer) => {
          const chunk = buffer + data.toString();
          const lines = chunk.split('\n');
          buffer = lines.pop() ?? ''; // keep incomplete last line

          for (const line of lines) {
            if (line.trim()) {
              emitter.emit('line', line);
            }
          }
        });

        channel.stderr.on('data', (data: Buffer) => {
          const chunk = buffer + data.toString();
          const lines = chunk.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            if (line.trim()) {
              emitter.emit('line', line);
            }
          }
        });

        channel.on('close', () => {
          if (buffer.trim()) emitter.emit('line', buffer);
          emitter.emit('close');
        });

        channel.on('error', (err: Error) => {
          emitter.emit('error', err);
        });

        resolve(emitter);
      });
    });
  }
}
