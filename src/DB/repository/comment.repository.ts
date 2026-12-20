import type { Model } from "mongoose";
import { DBRepository } from "./db.repository";
import commentModel, { IComment } from "../models/comment.model";

export class commentRepository extends DBRepository<IComment> {
    constructor(public readonly model: Model<IComment> = commentModel) {
        super(model)
    }
  
}
