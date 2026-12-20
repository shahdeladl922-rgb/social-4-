import nodemailer, { SendMailOptions } from "nodemailer";
import { randomInt } from 'node:crypto';
import { PASS_EMAIL, USER_EMAIL } from "../../config/config.service";





interface ISendEmail {
    to : string;
    subject:string;
    html?:string;
    attachments?: SendMailOptions['attachments'];
}
const sendEmail = async ({ to, subject, html, attachments } : ISendEmail) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: USER_EMAIL,
            pass: PASS_EMAIL
        }
    })

    const info = await transporter.sendMail({
        from: `"shahd" ${USER_EMAIL}`,
        to,
        subject,
        html: html || "<b>Hello world?</b>",
        attachments: attachments || []
    });
    return info.accepted.length > 0 ? true : false;
}


export const generate_otp = async ()=>{
    return randomInt(100000,1000000).toString();
}

export default sendEmail;