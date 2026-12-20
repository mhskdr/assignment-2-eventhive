import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { parseId, validateEvent } from "../../utils/validation";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response) => {
  validateEvent(req.body);
  const result = await eventService.createEventIntoDB(req.user!.id, req.body);
  sendResponse(res, 201, "Event created successfully", result);
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = typeof req.query["search"] === "string" ? req.query["search"].trim() : "";
  const result = await eventService.getAllEventsFromDB(search);
  sendResponse(res, 200, "Events retrieved successfully", result);
};

const getSingleEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params["id"]);
  const result = await eventService.getSingleEventFromDB(id);
  sendResponse(res, 200, "Event retrieved successfully", result);
};

const updateEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params["id"]);
  validateEvent(req.body, true);
  const result = await eventService.updateEventFromDB(id, req.user!.id, req.body);
  sendResponse(res, 200, "Event updated successfully", result);
};

const deleteEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params["id"]);
  await eventService.deleteEventFromDB(id, req.user!.id);
  sendResponse(res, 200, "Event deleted successfully", null);
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
