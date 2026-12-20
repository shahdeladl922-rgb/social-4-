
import { NextFunction, Request, Response } from 'express';



interface ISuccessResponse {
    res:Response;
    message?:string;
    statusCode?:number;
    data?:any
}


export const success_response = ({
    res,
    message = "Done",
    statusCode,
    data = undefined
} : ISuccessResponse) => {
    return res.status(statusCode || 200).json({ message, data })
}



// export const success_response=(fn:Function)=>{
// return async(req:Request,res:Response,next:NextFunction)=>{
//     const {message="done",data=undefined,statusCode=200}=await fn(req,res,next)
//     if(res.headersSent) return
//     return res.status(statusCode).json({message,data})
// }
// }