export interface AppConfig {
  port: number;
  nodeEnv: 'development' | 'production' | 'test';
  databaseUrl: string;
  dbSchema: string;
  dbPool: { min: number; max: number };
  meili: { host: string; apiKey: string };
  aiParserProvider: 'mock' | 'openai';
  confidence: { auto: number; review: number };
}

export default (): AppConfig => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required. Copy .env.example to .env.');
  }
  return {
    port: Number(process.env.PORT ?? 3002),
    nodeEnv: (process.env.NODE_ENV as AppConfig['nodeEnv']) ?? 'development',
    databaseUrl,
    dbSchema: process.env.DB_SCHEMA ?? 'smartsupply',
    dbPool: {
      min: Number(process.env.DB_POOL_MIN ?? 2),
      max: Number(process.env.DB_POOL_MAX ?? 10),
    },
    meili: {
      host: process.env.MEILI_HOST ?? 'http://localhost:7700',
      apiKey: process.env.MEILI_MASTER_KEY ?? '',
    },
    aiParserProvider:
      (process.env.AI_PARSER_PROVIDER as AppConfig['aiParserProvider']) ?? 'mock',
    confidence: {
      auto: Number(process.env.CONFIDENCE_AUTO ?? 0.95),
      review: Number(process.env.CONFIDENCE_REVIEW ?? 0.75),
    },
  };
};
