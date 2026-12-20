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
const google_auth_library_1 = require("google-auth-library");
const globalErrorHandling_1 = require("../../common/utils/globalErrorHandling");
const user_repository_1 = require("../../DB/repository/user.repository");
const encrypt_1 = require("../../common/security/encrypt");
const hash_1 = require("../../common/security/hash");
const success_response_1 = require("../../common/utils/success.response");
const sendEmail_1 = __importStar(require("../../common/service/sendEmail"));
const bcrypt_1 = require("bcrypt");
const event_1 = require("../../common/utils/event");
const emailTemplate_1 = require("../../common/utils/emailTemplate");
const connectionRadis_1 = __importDefault(require("../../DB/connectionRadis"));
const auth_helper_1 = require("./auth.helper");
const node_crypto_1 = require("node:crypto");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_service_1 = require("../../config/config.service");
const user_enum_1 = require("../../common/enum/user.enum");
const s3_service_1 = require("../../common/service/s3.service");
const client = new google_auth_library_1.OAuth2Client();
class AuthService {
    _userRepo = new user_repository_1.userRepository();
    s3Service = new s3_service_1.S3Service;
    constructor() { }
    //=========================sign up============================//
    signUp = async (req, res, next) => {
        let { phone, password, email, lName, fName, gender, username } = req.body;
        const emailExist = await this._userRepo.findOne({ filter: { email } });
        if (emailExist)
            throw new globalErrorHandling_1.AppError("email already exist", 409);
        const otp = await (0, sendEmail_1.generate_otp)();
        const otpHash = (0, bcrypt_1.hashSync)(otp, 12);
        event_1.eventEmitter.emit("confirm_email", async () => {
            await (0, sendEmail_1.default)({
                to: email,
                subject: "Confirm Your social app Email",
                html: (0, emailTemplate_1.confirmEmailTemplate)(otp)
            });
        });
        await connectionRadis_1.default.setValue({
            key: `otp::${email}`,
            value: otpHash,
            ttl: 60 * 20
        });
        await connectionRadis_1.default.setValue({
            key: `otp::max::${email}`,
            value: "1",
            ttl: 60 * 5
        });
        const user = await this._userRepo.create({
            phone: (0, encrypt_1.Encrypt)(phone),
            password: await (0, hash_1.Hash)(password),
            email,
            lName,
            fName,
            username,
            gender
        });
        (0, success_response_1.success_response)({
            res,
            message: "done",
            statusCode: 200,
            data: user
        });
    };
    //=========================test ============================//
    test = async (req, res, next) => {
        const keys = await this.s3Service.uploadFiles({
            files: req.files,
            path: "attachments"
        });
        res.status(200).json({ message: "done", keys });
    };
    //=========================reSendOtp============================//
    reSendOtp = async (req, res, next) => {
        const { email } = req.body;
        await (0, auth_helper_1.sendEmailOtp)({ email, isConfirmed: false });
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done",
        });
    };
    //=========================confirmEmail============================//
    confirmEmail = async (req, res, next) => {
        const { email, otp } = req.body;
        const otpValue = await connectionRadis_1.default.getValue(`otp::${email}`);
        if (!otpValue) {
            throw new globalErrorHandling_1.AppError("otp expire", 400);
        }
        if (!(0, bcrypt_1.compareSync)(otp, otpValue)) {
            throw new globalErrorHandling_1.AppError("inValid otp", 400);
        }
        const user = await this._userRepo.findOneAndUpdate({
            filter: {
                email,
                isConfirmed: false
            },
            update: {
                isConfirmed: true
            }
        });
        if (!user) {
            throw new globalErrorHandling_1.AppError("user not exist or already exists", 400);
        }
        await connectionRadis_1.default.deleteKey(`otp::${email}`);
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done",
            data: user
        });
    };
    //=========================login============================//
    login = async (req, res, next) => {
        const { email, password } = req.body;
        const user = await this._userRepo.findOne({
            filter: {
                email: email.toLowerCase(),
                // provider: ProviderEnum.system,
                isConfirmed: true
            }
        });
        if (!user) {
            throw new globalErrorHandling_1.AppError("email not exist or you can signup first.");
        }
        if (!await (0, hash_1.Compare)(password, user.password)) {
            throw new globalErrorHandling_1.AppError("inValid password.");
        }
        const tokenId = (0, node_crypto_1.randomUUID)();
        const access_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_1.ACCESS_TOKEN_SIGNITURE, {
            expiresIn: "1d",
            jwtid: tokenId
        });
        const refresh_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_1.REFRESH_TOKEN_SIGNITURE, {
            expiresIn: "1d",
            jwtid: tokenId
        });
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done",
            data: { access_token, refresh_token }
        });
    };
    //=========================refreshToken============================//
    refreshToken = async (req, res, next) => {
        const { authorization } = req.headers;
        if (!authorization)
            throw new globalErrorHandling_1.AppError("token not exist", 404);
        const decoded = jsonwebtoken_1.default.verify(authorization, config_service_1.REFRESH_TOKEN_SIGNITURE);
        if (typeof decoded === "string" || typeof decoded.id !== "string" || typeof decoded.email !== "string")
            throw new globalErrorHandling_1.AppError("Invalid token", 404);
        const tokenPayload = decoded;
        const user = await this._userRepo.findOne({
            filter: { email: tokenPayload.email.toLowerCase() }
        });
        if (!user)
            throw new globalErrorHandling_1.AppError("user not found");
        const access_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_1.ACCESS_TOKEN_SIGNITURE, {
            expiresIn: 60 * 5
        });
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done",
            data: access_token
        });
    };
    //=========================resetPassword============================//
    resetPassword = async (req, res, next) => {
        const { email, code, password } = req.body;
        const otp = await connectionRadis_1.default.getValue(`resetPassword::${email}`);
        if (!otp)
            throw new globalErrorHandling_1.AppError("otp expire");
        if (!await (0, bcrypt_1.compare)(code, otp))
            throw new globalErrorHandling_1.AppError("inValid otp");
        const user = await this._userRepo.findOneAndUpdate({
            filter: {
                email,
                isConfirmed: true
            },
            update: {
                password: await (0, hash_1.Hash)(password, 12),
                changeCredendialAt: new Date()
            }
        });
        if (!user) {
            throw new globalErrorHandling_1.AppError("user not exist or already exists", 400);
        }
        await connectionRadis_1.default.deleteKey(`resetPassword::${email}`);
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done"
        });
    };
    //=========================signinWithGmail============================//
    signinWithGmail = async (req, res, next) => {
        const { idToken } = req.body;
        if (!config_service_1.AUDIENCE_EMAIL) {
            throw new globalErrorHandling_1.AppError("google client id missing");
        }
        const decoded = await client.verifyIdToken({
            idToken,
            audience: config_service_1.AUDIENCE_EMAIL
        });
        const payload = decoded.getPayload();
        if (!payload?.email || !payload.email_verified) {
            throw new globalErrorHandling_1.AppError("invalid google account");
        }
        const { family_name, given_name, picture, email_verified, email } = payload;
        let user = await this._userRepo.findOne({ filter: { email: email.toLowerCase() } });
        if (!user) {
            user = await this._userRepo.create({
                fName: given_name || "",
                lName: family_name || "",
                email: email.toLocaleLowerCase(),
                profileImage: picture || "",
                isConfirmed: true,
                provider: user_enum_1.ProviderEnum.google
            });
        }
        if (user.provider === user_enum_1.ProviderEnum.system) {
            throw new globalErrorHandling_1.AppError("login with system only");
        }
        const access_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_1.ACCESS_TOKEN_SIGNITURE, {
            expiresIn: 60 * 5
        });
        const refresh_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_1.REFRESH_TOKEN_SIGNITURE);
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done",
            data: { access_token, refresh_token }
        });
    };
}
exports.default = new AuthService();
