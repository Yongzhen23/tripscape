import type { IncomingMessage, ServerResponse } from 'node:http'

export interface AccountHandler {
  handle: (req: IncomingMessage, res: ServerResponse) => Promise<boolean>
  close: () => void
}

export function createAccountHandler(options: { dbPath: string }): AccountHandler
