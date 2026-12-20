import  { NextFunction, Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import  { IUser } from '../../DB/models/user.model';
import { AppError } from '../../common/utils/globalErrorHandling';
import { userRepository } from '../../DB/repository/user.repository';
import { Encrypt } from '../../common/security/encrypt';
import { Compare, Hash } from '../../common/security/hash';
import { success_response } from '../../common/utils/success.response';
import sendEmail, { generate_otp } from '../../common/service/sendEmail';
import { compare, compareSync, hashSync } from 'bcrypt';
import { eventEmitter } from '../../common/utils/event';
import { confirmEmailTemplate } from '../../common/utils/emailTemplate';
import  RedisService  from '../../DB/connectionRadis';
import { sendEmailOtp } from './auth.helper';
import { randomUUID } from 'node:crypto';
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SIGNITURE, AUDIENCE_EMAIL, REFRESH_TOKEN_SIGNITURE } from '../../config/config.service';
import { ProviderEnum } from '../../common/enum/user.enum';
import { S3Service } from '../../common/service/s3.service';
const client = new OAuth2Client();

interface ITokenPayload extends jwt.JwtPayload{
    id:string;
    email:string;
    jti:string 
    iat:number 
}
class AuthService {

private readonly _userRepo = new userRepository()
private readonly s3Service = new S3Service


    constructor () {}

    //=========================sign up============================//
    signUp = async (req:Request,res:Response,next:NextFunction) => {

    let {phone,password,email,lName,fName,gender,username}:IUser= req.body;

    const emailExist = await this._userRepo.findOne({filter:{email}})

    if (emailExist) throw new AppError("email already exist",409)


    const otp = await generate_otp();
    const otpHash = hashSync(otp, 12);



    eventEmitter.emit("confirm_email", async () => {
        await sendEmail({
            to: email,
            subject: "Confirm Your social app Email",
            html: confirmEmailTemplate(otp)
        });
    })

    await RedisService.setValue({
        key: `otp::${email}`,
        value: otpHash,
        ttl: 60 * 20
    });
    await RedisService.setValue({
        key: `otp::max::${email}`,
        value: "1",
        ttl: 60 * 5
    });



    const user =  await this._userRepo.create({
    phone : Encrypt(phone as string),
    password : await Hash(password),
    email,
    lName,
    fName,
    username,
    gender
    }as Partial<IUser>)

    success_response({
    res,
    message:"done",
    statusCode:200,
    data:user
});
    }


 //=========================test ============================//
    test = async (req:Request,res:Response,next:NextFunction) => {

    const keys = await this.s3Service.uploadFiles({
        files:req.files as Express.Multer.File[],
        path:"attachments"
    })

res.status(200).json({message:"done",keys})
    }




    //=========================reSendOtp============================//
    reSendOtp = async (req:Request,res:Response,next:NextFunction) => {
    const { email } = req.body;
    await sendEmailOtp({ email, isConfirmed: false });
    success_response({
        res,
        statusCode: 200,
        message: "Done",
    })
}

 //=========================confirmEmail============================//
    confirmEmail = async (req:Request,res:Response,next:NextFunction) => {

    const { email, otp } = req.body;
    const otpValue = await RedisService.getValue(`otp::${email}`)

    if (!otpValue) {
        throw new AppError("otp expire",  400 );
    }
    if (!compareSync(otp, otpValue)) {
        throw new AppError("inValid otp",  400 );
    }

    const user = await this._userRepo.findOneAndUpdate({
        
        filter: {
            email,
            isConfirmed:  false 
        },
        update: {
            isConfirmed: true
        }
    });

    if (!user) {
        throw new AppError("user not exist or already exists",  400 );
    }

    await RedisService.deleteKey(`otp::${email}`)
    success_response({
        res,
        statusCode: 200,
        message: "Done",
        data: user
    })
}


//=========================login============================//

    login = async (req:Request,res:Response,next:NextFunction) => {

    const { email, password } = req.body;
    const user = await this._userRepo.findOne(
        {
            filter: {
                email: email.toLowerCase(),
                // provider: ProviderEnum.system,
                isConfirmed: true
            }
        }
    );
    if (!user) {
        throw new AppError("email not exist or you can signup first.");
    }
   
    if (!await Compare(password, user.password)) {
        throw new AppError("inValid password.");
    }
    const tokenId = randomUUID();
    const access_token = jwt.sign({ id: user._id, email: user.email }, ACCESS_TOKEN_SIGNITURE, {
        expiresIn: "1d",
        jwtid: tokenId
    });
    const refresh_token = jwt.sign({ id: user._id, email: user.email }, REFRESH_TOKEN_SIGNITURE, {
        expiresIn: "1d",
        jwtid: tokenId
    });
    success_response({
        res,
        statusCode: 200,
        message: "Done",
        data: { access_token, refresh_token }
    })
}

//=========================refreshToken============================//
 refreshToken = async (req:Request, res:Response, next:NextFunction) => { 

    const { authorization } = req.headers;

    if (!authorization) throw new AppError("token not exist", 404 );
  
    const decoded = jwt.verify(authorization, REFRESH_TOKEN_SIGNITURE);

    if (typeof decoded === "string" || typeof decoded.id !== "string" || typeof decoded.email !== "string")  throw new AppError("Invalid token",  404 );
   
    const tokenPayload = decoded as ITokenPayload;

    const user = await this._userRepo.findOne(
        {
            filter: { email: tokenPayload.email.toLowerCase() }
        }
    );

    if (!user) throw new AppError("user not found")
  

    const access_token = jwt.sign({ id: user._id, email: user.email }, ACCESS_TOKEN_SIGNITURE, {
        expiresIn: 60 * 5
    });
    success_response({
        res,
        statusCode: 200,
        message: "Done",
        data: access_token
    });

}

//=========================resetPassword============================//
    resetPassword = async (req:Request,res:Response,next:NextFunction) => {

    const { email, code, password } = req.body;

    const otp = await RedisService.getValue(`resetPassword::${email}`);

    if (!otp) throw new AppError("otp expire");

    if (!await compare(code, otp)) throw new AppError("inValid otp");

    const user = await this._userRepo.findOneAndUpdate({

        filter: {
            email,
            isConfirmed: true
        },
        update: {
            password: await Hash(password, 12),
            changeCredendialAt: new Date()
        }
    });

    if (!user) {
        throw new AppError("user not exist or already exists" ,400 );
    }

    await RedisService.deleteKey(`resetPassword::${email}`);

    success_response({
        res,
        statusCode: 200,
        message: "Done"
    });
}

//=========================signinWithGmail============================//
    signinWithGmail = async (req:Request,res:Response,next:NextFunction) => {

    const { idToken }:{idToken:string} = req.body;
    if (!AUDIENCE_EMAIL) {
    throw new AppError("google client id missing");
}
    const decoded = await client.verifyIdToken({
        idToken,
        audience: AUDIENCE_EMAIL
    });
    const payload = decoded.getPayload();
    if (!payload?.email || !payload.email_verified) {
         throw new AppError("invalid google account");
    }
    const { family_name, given_name, picture, email_verified, email } = payload;

    let user = await this._userRepo.findOne({filter:{ email: email.toLowerCase() }});

    if (!user) {
        user = await this._userRepo.create({
            fName: given_name || "",
            lName: family_name || "",
            email: email.toLocaleLowerCase(),
            profileImage: picture || "",
            isConfirmed: true,
            provider: ProviderEnum.google
        })
    }

    if (user.provider === ProviderEnum.system) {
        throw new AppError("login with system only");

    }


    const access_token = jwt.sign({ id: user._id, email: user.email }, ACCESS_TOKEN_SIGNITURE, {
        expiresIn: 60 * 5
    });
    const refresh_token = jwt.sign({ id: user._id, email: user.email }, REFRESH_TOKEN_SIGNITURE);

    success_response({
        res,
        statusCode: 200,
        message: "Done",
        data: { access_token, refresh_token }
    })

}



}


export default new AuthService();