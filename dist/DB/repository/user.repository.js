"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRepository = void 0;
const user_model_1 = __importDefault(require("../models/user.model"));
const db_repository_1 = require("./db.repository");
class userRepository extends db_repository_1.DBRepository {
    model;
    constructor(model = user_model_1.default) {
        super(model);
        this.model = model;
    }
    createUser = async (data) => {
        return await this.model.create([data]);
    };
}
exports.userRepository = userRepository;
