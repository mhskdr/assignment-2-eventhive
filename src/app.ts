import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import cors from "cors";
// import cookieParser from "cookie-parser";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";
import notFound from "./middleware/notFound.middleware";
import globalErrorHandler from "./middleware/error.middleware";

const app: Application = express();

const corsOptions = {
  origin: ["http://localhost:4000",
    "https://event-hive-lac-beta.vercel.app"],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
// app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is EventHive API 1.0",
    author: "mhskdr",
  });
});

app.use(notFound);
app.use(globalErrorHandler);
export default app;