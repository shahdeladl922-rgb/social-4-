"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationRepository = void 0;
const db_repository_1 = require("./db.repository");
const notification_model_1 = __importDefault(require("../models/notification.model"));
class notificationRepository extends db_repository_1.DBRepository {
    model;
    constructor(model = notification_model_1.default) {
        super(model);
        this.model = model;
    }
}
exports.notificationRepository = notificationRepository;
