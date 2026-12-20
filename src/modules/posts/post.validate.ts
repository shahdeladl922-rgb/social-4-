
import * as z from "zod";
import { GenderEnum } from "../../common/enum/user.enum";
import { generalRules } from "../../common/utils/generalRules";
import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum";


export const createPostSchema = {
    body:z.strictObject({
        content:z.string().trim().optional(),
        attachments:z.array(generalRules.file).optional(),
        tags:z.array(generalRules.id).optional(),
        allowComment:z.enum(AllowEnum).default(AllowEnum.allow),
        availability:z.enum(AvailabilityEnum).default(AvailabilityEnum.public),
        
    }).superRefine((arg,ctx)=>{
if (!arg.content && arg.attachments?.length) {
    ctx.addIssue({
        code:"custom",
        message:"content is required",
        path:["content"]
    })
    
}
if (arg.tags?.length ) {
    const uniqueTags = new Set(arg.tags)
    if (uniqueTags.size !== arg.tags.length) {
       ctx.addIssue({
        code:"custom",
        message:"Duplicate tags",
        path:["tags"]
    }) 
    }
    
}
    })
}
export const updatePostSchema = {
    body:z.strictObject({
        content:z.string().trim().optional(),
        attachments:z.array(generalRules.file).optional(),
        tags:z.array(generalRules.id).optional(),
        removeTags:z.array(generalRules.id).optional(),
        removeFiles:z.array(z.string()).optional(),
        allowComment:z.enum(AllowEnum).default(AllowEnum.allow),
        availability:z.enum(AvailabilityEnum).default(AvailabilityEnum.public),
        
    }).superRefine((arg,ctx)=>{
if (!arg.content && arg.attachments?.length) {
    ctx.addIssue({
        code:"custom",
        message:"content is required",
        path:["content"]
    })
    
}
if (arg.tags?.length ) {
    const uniqueTags = new Set(arg.tags)
    if (uniqueTags.size !== arg.tags.length) {
       ctx.addIssue({
        code:"custom",
        message:"Duplicate tags",
        path:["tags"]
    }) 
    }
    
}
    })
}
