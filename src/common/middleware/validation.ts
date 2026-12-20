import { NextFunction, Request,Response } from "express"
import { AppError } from "../utils/globalErrorHandling";
import type { ZodType } from "zod";


type ReqType = keyof Request;
type SchemaType = Partial<Record<ReqType,ZodType>>


export const Validation = (schema:SchemaType)=>{
return (req:Request,res:Response,next:NextFunction)=>{
    const resultError = [];
    for (const key of Object.keys(schema) as ReqType[]) {

        if (req.file) {
            req.body.attachment=req.file
        }
        if (req.files) {
            req.body.attachments=req.files
        }

        if(!schema[key]) continue;

        const {success,error}= schema[key].safeParse(req[key]);

        if (!success) {
            resultError.push(error.message)
        }
    }
    if (resultError.length>0) {
        throw new AppError(JSON.parse(resultError.join(",")),400)
    }
next();
}
}