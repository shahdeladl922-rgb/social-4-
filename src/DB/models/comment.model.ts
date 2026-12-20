import mongoose, { Types } from "mongoose";

export interface IComment {
    content:string;
    attachments:string[];
    folderId:string;
    createdBy:Types.ObjectId;
    tags?:Types.ObjectId[];
    likes?:Types.ObjectId[];
    postId :Types.ObjectId;
    commentId? :Types.ObjectId;
}

const commentSchema = new mongoose.Schema<IComment>({
    content:{type:String,trim:true,required:function(){return !this.attachments.length}},
    attachments:[String],
    folderId:{type:String,trim:true,required:true},
    createdBy:{type:Types.ObjectId,ref:"User",required:true},
    tags:[{type:Types.ObjectId,ref:"User"}],
    likes:[{type:Types.ObjectId,ref:"User"}],
    postId:{
        type:Types.ObjectId,
        ref:"Post",
        Required:true
    },
    commentId:{
        type:Types.ObjectId,
        ref:"comment",
        Required:false
    },


    
},{
    timestamps:true,
    strictQuery:true
});

const commentModel = mongoose.models.comment||mongoose.model<IComment>("comment",commentSchema);
export default commentModel;