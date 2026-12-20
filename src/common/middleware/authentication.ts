import { NextFunction, Request, Response } from "express";
import { userRepository } from "../../DB/repository/user.repository";
import jwt, { JwtPayload } from "jsonwebtoken";
import { ACCESS_TOKEN_SIGNITURE } from "../../config/config.service";
import { AppError } from "../utils/globalErrorHandling";

const _userRepo = new userRepository();
export const authentication = async (req:Request, res:Response, next:NextFunction) => {
    const { authorization } = req.headers;
    if (!authorization) {
        throw new AppError("authorization not exist", 404 );
    }
    const [prefix,token] = authorization.split(" ");
    if (!token) {
        throw new AppError("token not exist", 404 );
    }
switch (prefix) {
    case "Bearer":
    const decoded = jwt.verify(token, ACCESS_TOKEN_SIGNITURE) as JwtPayload;
    if (!decoded) {
        throw new AppError("Invalid payload",  404 );
    }
    const user = await _userRepo.findOne(
        {
            filter: { _id: decoded.id }
        }
    );
    if (!user) {
        throw new AppError("user not exist");
    };
    req.user = user;
    req.decoded = decoded;

        break;
case "basic":
    const data = Buffer.from(token,"base64").toString()
    const[email,password]=data.split(":")
    const userExist = await _userRepo.findOne({
            filter: { email } as any

    })
    if (!userExist) {
        throw new AppError("user not exist");
    };
    req.user = userExist;
    break;
    default:
        break;
}

    next();

}