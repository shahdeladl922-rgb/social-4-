"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.success_response = void 0;
const success_response = ({ res, message = "Done", statusCode, data = undefined }) => {
    return res.status(statusCode || 200).json({ message, data });
};
exports.success_response = success_response;
// export const success_response=(fn:Function)=>{
// return async(req:Request,res:Response,next:NextFunction)=>{
//     const {message="done",data=undefined,statusCode=200}=await fn(req,res,next)
//     if(res.headersSent) return
//     return res.status(statusCode).json({message,data})
// }
// }
