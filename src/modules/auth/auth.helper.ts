import { hashSync } from "bcrypt";
import sendEmail, { generate_otp } from "../../common/service/sendEmail";
import { AppError } from "../../common/utils/globalErrorHandling";
import  RedisService  from "../../DB/connectionRadis";
import { eventEmitter } from "../../common/utils/event";
import { confirmEmailTemplate } from "../../common/utils/emailTemplate";
import { userRepository } from "../../DB/repository/user.repository";




const  _userRepo = new userRepository();
export const sendEmailOtp = async ({
    email, 
    isConfirmed,
    subject = "confirm email" 
    } :
    {email:string,
        isConfirmed:boolean,
        subject?:string
    }) => {

    const isBlocked = await RedisService.ttl(`otp::block::${email}`) ?? -2;

    if (isBlocked > 0) {
        throw new AppError(`you blocked,you can resend otp after ${isBlocked} seconds`);
    };
    if (isBlocked < 0) {
        if (await RedisService.getValue(`otp::max::${email}`) >= 3) {
            await RedisService.setValue({
                key: `otp::max::${email}`,
                value: "0",
                ttl: 60 * 5
            })
        }
    };


    const ttlOtp = await RedisService.ttl(`otp::${email}`) ?? -2 ;
    if (ttlOtp > 0) {
        throw new Error(`you can resend otp after ${ttlOtp} seconds`);
    };
    const max_otp = await RedisService.getValue(`otp::max::${email}`)
    if (max_otp >= 3) {
        await RedisService.setValue({
            key: `otp::block::${email}`,
            value: "1",
            ttl: 60 * 10
        })
        throw new Error(`you have exceeded the maxiam `);
    };
    const user = await _userRepo.findOne({
        filter :{
            email:email.toLowerCase(),
        isConfirmed
        }
    })
    if (!user) {
        throw new Error("email not exist or already confirmed");
    }
    const otp = await generate_otp()
    const hashOtp = hashSync(otp, 12)
    await RedisService.setValue({
        key: `otp::${email}`,
        value: hashOtp,
        ttl: 60 * 20
    })
    eventEmitter.emit("confirm_email",
        async () => {
            await sendEmail({
                to: email,
                subject,
                html: confirmEmailTemplate(otp)
            })
        }
    );
    await RedisService.incr(`otp::max::${email}`)
}