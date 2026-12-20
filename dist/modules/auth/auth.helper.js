"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmailOtp = void 0;
const bcrypt_1 = require("bcrypt");
const sendEmail_1 = __importStar(require("../../common/service/sendEmail"));
const globalErrorHandling_1 = require("../../common/utils/globalErrorHandling");
const connectionRadis_1 = __importDefault(require("../../DB/connectionRadis"));
const event_1 = require("../../common/utils/event");
const emailTemplate_1 = require("../../common/utils/emailTemplate");
const user_repository_1 = require("../../DB/repository/user.repository");
const _userRepo = new user_repository_1.userRepository();
const sendEmailOtp = async ({ email, isConfirmed, subject = "confirm email" }) => {
    const isBlocked = await connectionRadis_1.default.ttl(`otp::block::${email}`) ?? -2;
    if (isBlocked > 0) {
        throw new globalErrorHandling_1.AppError(`you blocked,you can resend otp after ${isBlocked} seconds`);
    }
    ;
    if (isBlocked < 0) {
        if (await connectionRadis_1.default.getValue(`otp::max::${email}`) >= 3) {
            await connectionRadis_1.default.setValue({
                key: `otp::max::${email}`,
                value: "0",
                ttl: 60 * 5
            });
        }
    }
    ;
    const ttlOtp = await connectionRadis_1.default.ttl(`otp::${email}`) ?? -2;
    if (ttlOtp > 0) {
        throw new Error(`you can resend otp after ${ttlOtp} seconds`);
    }
    ;
    const max_otp = await connectionRadis_1.default.getValue(`otp::max::${email}`);
    if (max_otp >= 3) {
        await connectionRadis_1.default.setValue({
            key: `otp::block::${email}`,
            value: "1",
            ttl: 60 * 10
        });
        throw new Error(`you have exceeded the maxiam `);
    }
    ;
    const user = await _userRepo.findOne({
        filter: {
            email: email.toLowerCase(),
            isConfirmed
        }
    });
    if (!user) {
        throw new Error("email not exist or already confirmed");
    }
    const otp = await (0, sendEmail_1.generate_otp)();
    const hashOtp = (0, bcrypt_1.hashSync)(otp, 12);
    await connectionRadis_1.default.setValue({
        key: `otp::${email}`,
        value: hashOtp,
        ttl: 60 * 20
    });
    event_1.eventEmitter.emit("confirm_email", async () => {
        await (0, sendEmail_1.default)({
            to: email,
            subject,
            html: (0, emailTemplate_1.confirmEmailTemplate)(otp)
        });
    });
    await connectionRadis_1.default.incr(`otp::max::${email}`);
};
exports.sendEmailOtp = sendEmailOtp;
