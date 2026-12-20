try {
  process.loadEnvFile();
} catch {
  // .env is optional
}

function readNumber(name: string, defaultValue: number) {
  const text = process.env[name];
  if (!text) return defaultValue;

  const value = Number(text);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a whole number, got "${text}"`);
  }
  return value;
}

export function getConfig() {
  return {
    port: readNumber('PORT', 3000),
    stockCount: readNumber('STOCK_COUNT', 25),
    tickMs: readNumber('TICK_MS', 500),
    maxClients: readNumber('MAX_CLIENTS', 1000),
  };
}
