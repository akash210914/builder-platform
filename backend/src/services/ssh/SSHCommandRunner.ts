import { Client } from 'ssh2';

export class SSHCommandRunner {
  static exec(client: Client, command: string, timeoutMs = 15000): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Command timed out: ${command}`)), timeoutMs);

      client.exec(command, (err, stream) => {
        if (err) {
          clearTimeout(timer);
          reject(err);
          return;
        }

        let stdout = '';
        let stderr = '';

        stream.on('data', (data: Buffer) => {
          stdout += data.toString();
        });

        stream.stderr.on('data', (data: Buffer) => {
          stderr += data.toString();
        });

        stream.on('close', (code: number) => {
          clearTimeout(timer);
          if (code !== 0 && stderr) {
            reject(new Error(`Command failed (exit ${code}): ${stderr.trim()}`));
          } else {
            resolve(stdout);
          }
        });

        stream.on('error', (err: Error) => {
          clearTimeout(timer);
          reject(err);
        });
      });
    });
  }
}
