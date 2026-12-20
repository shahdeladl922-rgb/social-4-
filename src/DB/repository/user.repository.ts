import userModel, { IUser } from "../models/user.model";
import type {Model} from "mongoose";
import {DBRepository} from "./db.repository";



export class userRepository extends DBRepository<IUser>{
    constructor(public readonly model:Model<IUser> = userModel){
        super(model)
    }
    createUser = async(data:Partial<IUser>)=>{
        return await this.model.create([data])
    }
}