import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { errorHandler } from "./middlewares/error-handler";
import { logger } from "./middlewares/logger.middleware";
import { notFound } from "./middlewares/not-found.middleware";
import routes from "./routes";

export const app = express();

// Origin jaringan lokal (hanya dipakai bila CORS_ALLOW_LAN=true)
const POLA_LAN = /^https?:\/\/(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})(:\d{1,5})?$/;

app.disable("x-powered-by");

// Header keamanan dasar
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// CORS: hanya origin di CORS_ORIGINS (permintaan tanpa Origin, mis. Postman/curl, tetap diizinkan)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin) || (env.corsLan && POLA_LAN.test(origin))) return callback(null, true);
      return callback(null, false); // tanpa header CORS => diblokir browser
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
);

app.use(logger);
app.use(express.json({ limit: "5mb" })); // foto sampul base64
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);
