import z from "zod"
import { Types } from "mongoose"

export const generalRules = {
    id: z.string().refine((value) => {
        return Types.ObjectId.isValid(value) ? true : false
    }),
    file: z.object({
        fieldname: z.string().optional(),
        originalname: z.string(),
        encoding: z.string(),
        mimetype: z.string(),
        path: z.string().optional(),
        buffer:z.string().optional(),
        destination: z.string().optional(),
        filename: z.string(),
        size: z.number(),
    }),

    token: z.object({
        authorization: z.string(),
        "postman-token": z.string(),
        "content-type": z.string(),
        "content-length": z.string(),
        host: z.string(),
        "user-agent": z.string(),
        accept: z.string(),
        "accept-encoding": z.string(),
        connection: z.string(),
    })


}