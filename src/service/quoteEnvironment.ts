export const isQuoteDemo = process.env.VERCEL_ENV === "preview"
  || (process.env.TINTS_STAGING === "1" && process.env.TINTS_INTAKE_ALLOW_PREVIEW !== "1");
