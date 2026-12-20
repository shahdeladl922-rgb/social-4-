import  { NextFunction, Request, Response } from 'express';
import { userRepository } from '../../DB/repository/user.repository';
import { success_response } from '../../common/utils/success.response';
import { IFollow, IUser } from '../../DB/models/user.model';
import { Encrypt } from '../../common/security/encrypt';
import mongoose from 'mongoose';
import { AppError } from '../../common/utils/globalErrorHandling';




class UserService {

private readonly _userRepo = new userRepository()


    constructor () {}

    //=========================getProfile============================//
    getProfile = async (req:Request,res:Response,next:NextFunction) => {
        const user = req.user;

        if (!user) throw new AppError("user not found");
        const {password,...profile}=user.toObject();

        success_response({
        res,
        statusCode: 200,
        message: "Done",
        data: profile
    })
    }


 //=========================updateProfile============================//

     updateProfile = async (req:Request,res:Response,next:NextFunction) => {
    const user = req.user;

    if (!user) throw new AppError("user not found");

    const { fName, lName, username ,bio, profileImage, coverImage,isPrivate,phone } = req.body;


    let updateQuery:Partial<IUser> = {};

    if (fName !== undefined) {
        updateQuery.fName = fName
    }
    if (lName !== undefined) {
        updateQuery.lName = lName
    }
    if (username !== undefined) {
        updateQuery.username = username
    }
    if (bio !== undefined) {
        updateQuery.bio = bio
    }
    if (profileImage !== undefined) {
        updateQuery.profileImage = profileImage
    }
    if (coverImage !== undefined) {
        updateQuery.coverImage = coverImage
    }
    if (isPrivate !== undefined) {
        updateQuery.isPrivate = isPrivate
    }
    if (phone !== undefined) {
        updateQuery.phone = Encrypt(phone)
    }

    let updateUser = await this._userRepo.findByIdAndUpdate({
        id: user._id,
        update: updateQuery
    });
    if (!updateUser) throw new AppError("user not found");
    
    const {password,...profile}=updateUser.toObject(); 

    success_response({
        res,
        statusCode: 200,
        message: "Done",
        data: profile
    });
   
}

  //=========================follow============================//

follow = async (req: Request, res: Response, next: NextFunction) => {

    const  userId  = req.params.userId as string;

    const user = req.user;
     if (!user) throw new AppError("user not found");

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError("Invalid user id");
    }

    if (user._id.toString() === userId) {
        throw new AppError("You cannot follow yourself");
    }

    const targetUser = await this._userRepo.findById(
        new mongoose.Types.ObjectId(userId)
    );

    if (!targetUser) {
        throw new AppError("User not found");
    }

    const existingFollow = user.follow?.find(
        (item:IFollow) => item.userId.toString() === userId
    );

    if (existingFollow?.status === "follow") {
        throw new AppError("You are already following this user");
    }

    if (existingFollow) {
        existingFollow.status = "follow";
    } else {
        user.follow = user.follow || [];

        user.follow.push({
            userId: new mongoose.Types.ObjectId(userId),
            status: "follow",
        });
    }

    await user.save();
    

    return success_response({
        res,
        message: "User followed successfully"
    });
};
  //=========================unFollow============================//

unFollow = async (req: Request, res: Response, next: NextFunction) => {

    const  userId  = req.params.userId as string;

    const user = req.user;
     if (!user) throw new AppError("user not found");

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new Error("Invalid user id");
    }
    const existingFollow = user.follow?.find(
        (item:IFollow) => item.userId.toString() === userId
    );

    if (!existingFollow || existingFollow?.status === "unfollow") {
        throw new AppError("You are not following this user");
    }
        existingFollow.status = "unfollow";
    

    await user.save();


    return success_response({
        res,
        message: "User unfollowed successfully"
    });
};

  //=========================search============================//
 search = async (req: Request, res: Response, next: NextFunction)=>{
const {search}= req.query;
if (!search || typeof search !== "string") throw new AppError("search is required")

    const users = await this._userRepo.find({
        filter:{
            $or:[
                {fName:{$regex:search,$options:"i"}},
                {lNameName:{$regex:search,$options:"i"}},
                {username:{$regex:search,$options:"i"}},
            ]
        }
    })
    success_response({
        res,
        message:"done",
        data:{users}
    })

 }
  //=========================private||public============================//
 changePrivacy = async (req: Request, res: Response, next: NextFunction)=>{
    const user = req.user;
    if (!user) throw new AppError("user not found")
    user.isPrivate= !user.isPrivate;
    await user.save();
    success_response({
        res,
        message:"done",
        data:{isPrivate:user.isPrivate}
    })

 }

}


export default new UserService();