import * as z from "zod";
import { GenderEnum } from "../../common/enum/user.enum";


export const signUpSchema = {
    body:z.strictObject({
        fName:z.string().min(3).max(15).trim(),
        lName:z.string().min(3).max(15).trim(),
        username:z.string().min(3).max(15).trim(),
        email:z.string().email(),
        password:z.string().regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])\S{6,}$/),
        cPassword:z.string(),
        gender:z.enum(GenderEnum),
        phone:z.string().regex(/^01[0125]\d{8}$/),
    }).superRefine((data,ctx)=>{
if (data.password !==  data.cPassword) {
    ctx.addIssue({
        code:"custom",
        message:"password not match",
        path:["cPassword"]
    })
    
}
    })
}
export const loginSchema = {
    body:z.strictObject({
        email:z.string().email(),
        password:z.string().regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])\S{6,}$/), 
    })
}