"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generate_otp = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const node_crypto_1 = require("node:crypto");
const config_service_1 = require("../../config/config.service");
const sendEmail = async ({ to, subject, html, attachments }) => {
    const transporter = nodemailer_1.default.createTransport({
        service: "gmail",
        auth: {
            user: config_service_1.USER_EMAIL,
            pass: config_service_1.PASS_EMAIL
        }
    });
    const info = await transporter.sendMail({
        from: `"shahd" ${config_service_1.USER_EMAIL}`,
        to,
        subject,
        html: html || "<b>Hello world?</b>",
        attachments: attachments || []
    });
    return info.accepted.length > 0 ? true : false;
};
const generate_otp = async () => {
    return (0, node_crypto_1.randomInt)(100000, 1000000).toString();
};
exports.generate_otp = generate_otp;
exports.default = sendEmail;
