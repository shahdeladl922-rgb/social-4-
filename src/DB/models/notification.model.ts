import mongoose, { Types } from "mongoose";

export interface INotification {
    senderId: Types.ObjectId;
    recipientId: Types.ObjectId;
    commentId: Types.ObjectId;
    is_seen: boolean;
}

const notificationSchema = new mongoose.Schema<INotification>({
    senderId:{
        type:Types.ObjectId,
        ref:"User",
        required:true
    },
    recipientId:{
        type:Types.ObjectId,
        ref:"User",
        required:true
    },
    commentId:{
        type:Types.ObjectId,
        ref:"comment",
        required:true
    },
    is_seen:{
        type:Boolean,
        default:false
    }
},{
    timestamps:true
});

const notificationModel = mongoose.models.notification || mongoose.model<INotification>("notification",notificationSchema);
export default notificationModel;