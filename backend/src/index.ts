// backend/src/index.ts
import express from "express";
import cors from "cors";
import path from "path";

import venuesRouter from "./routes/venues";
import roomsRouter from "./routes/rooms";
import eventsRouter from "./routes/events";
import imagesRouter from "./routes/images";
import usersRouter from "./routes/users";
import bookingsRouter from "./routes/bookings";
import tagsRouter from "./routes/tags"; // we'll add this in step 2




const app = express();

const CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"];
app.use(cors({
  origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"],
}));
app.options("*", cors());


app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));
app.use("/api/images", imagesRouter);

app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));
app.use("/api/images", imagesRouter);

app.use(cors({
  origin: CORS_ORIGINS,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: false,
}));

// respond to preflight for any route (important)
app.options("*", cors({
  origin: CORS_ORIGINS,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());

// serve uploaded files
app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));
app.use("/api/users", usersRouter);



// CORS must be BEFORE any routes
app.use(cors({
  origin: CORS_ORIGINS,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: false, // we don't use cookies
}));


// Respond to preflight explicitly (helps some proxies)
app.options("*", cors({
  origin: CORS_ORIGINS,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());

// serve uploaded files
app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));

// Health
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Routers
app.use("/api/venues", venuesRouter);
app.use("/api/rooms", roomsRouter);
app.use("/api/events", eventsRouter);
app.use("/api/images", imagesRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/tags", tagsRouter); // add
// ^ make sure all imports are correct

const PORT = Number(process.env.PORT || 5000);
app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});



// CORS: allow your Vite dev server
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: false,
  })
);

// JSON body parser (keep before routers)
app.use(express.json());

// Serve static assets
app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));
app.use("/static", express.static(path.join(process.cwd(), "public", "images")));

// Health check
app.get("/api/health", (_req, res) => res.json({ ok: true }));




