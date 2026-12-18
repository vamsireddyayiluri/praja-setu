// Stub for the `server-only` import guard during Vitest runs. Next.js's
// bundler aliases `server-only` to a no-op on the server and to a throwing
// module on the client; Vitest has no such aliasing built in, so this file
// is mapped in vitest.config.ts to let server-only modules load under test.
export {};
