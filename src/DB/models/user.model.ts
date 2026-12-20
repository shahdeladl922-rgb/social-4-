import mongoose, { Types } from "mongoose";
import { GenderEnum, RoleEnum } from "../../common/enum/user.enum";
import { hashSync } from "bcrypt";
import sendEmail from "../../common/service/sendEmail";
import { ProviderEnum } from './../../common/enum/user.enum';



export interface IFollow {
    userId: mongoose.Types.ObjectId;
    status: "follow" | "unfollow";
}

export interface IUser {
    fName:string;
    lName:string;
    email:string;
    gender?:GenderEnum;
    role?:RoleEnum;
    phone?:string;
    password:string;
    isConfirmed?:boolean;
    profileImage?:string;
    changeCredendialAt?:Date;
    provider:ProviderEnum;
    username:string;
    bio?:string;
    coverImage?:string;
    isPrivate:boolean;
    follow?:IFollow[];
    friends:Types.ObjectId[];
}

const userSchema = new mongoose.Schema<IUser>({
    fName:{type:String,trim:true,required:true,minLength:3,maxLength:20},
    lName:{type:String,trim:true,required:true,minLength:3,maxLength:20},
    username:{type:String,trim:true,required:true},
    bio:{type:String,trim:true,maxLength:150},
    email:{type:String,trim:true,required:true,unique:true,lowercase:true},
    password:{type:String,trim:true,required:true},
    gender:{type:String,enum:[GenderEnum.male,GenderEnum.female],default:GenderEnum.male},
    role:{type:String,enum:[RoleEnum.user,RoleEnum.admin],default:RoleEnum.user},
    provider:{type:String,enum:[ProviderEnum.google,ProviderEnum.system],default:ProviderEnum.system},
    phone:String,
    isConfirmed:{type:Boolean,default:false},
    isPrivate:{type:Boolean,default:false},
    profileImage:String,
    coverImage:String,
    friends:[{type:Types.ObjectId,ref:"User"}],
    changeCredendialAt:Date,
    follow:[
       {
        userId:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"User"
        },
        status:{
            type:String,
            enum:["follow","unfollow"],
            default:"follow"
        }
       } 
    ]
},{
    timestamps:true,
    strictQuery:true
});

// userSchema.pre("validate",async function () {
//    console.log("=======pre validate==========");
//    console.log(this);
// });
// userSchema.pre("save",async function () {
//    console.log("=======pre save==========");
//    console.log(this);
//    this.password=hashSync(this.password,12)
// });
// userSchema.post("save",async function () {
//    console.log("=======post save==========");
//    console.log(this);
//    await sendEmail({to:this.email,subject:"confirm email"})
// });
// userSchema.post("validate",async function () {
//    console.log("=======post validate==========");
//    console.log(this);
   
// });











const userModel = mongoose.models.user||mongoose.model<IUser>("User",userSchema);
export default userModel;