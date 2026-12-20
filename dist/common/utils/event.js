"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventEmitter = void 0;
const events_1 = require("events");
exports.eventEmitter = new events_1.EventEmitter();
exports.eventEmitter.on("confirm_email", async (fn) => {
    fn();
});
