import type { Model } from "mongoose";
import { DBRepository } from "./db.repository";
import notificationModel, { INotification } from "../models/notification.model";


export class notificationRepository extends DBRepository<INotification> {
    constructor(public readonly model: Model<INotification> = notificationModel) {
        super(model)
    }
}