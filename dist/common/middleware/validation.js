"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Validation = void 0;
const globalErrorHandling_1 = require("../utils/globalErrorHandling");
const Validation = (schema) => {
    return (req, res, next) => {
        const resultError = [];
        for (const key of Object.keys(schema)) {
            if (req.file) {
                req.body.attachment = req.file;
            }
            if (req.files) {
                req.body.attachments = req.files;
            }
            if (!schema[key])
                continue;
            const { success, error } = schema[key].safeParse(req[key]);
            if (!success) {
                resultError.push(error.message);
            }
        }
        if (resultError.length > 0) {
            throw new globalErrorHandling_1.AppError(JSON.parse(resultError.join(",")), 400);
        }
        next();
    };
};
exports.Validation = Validation;
