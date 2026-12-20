
import express, { NextFunction, Request, Response } from 'express';
import cors from "cors";
import {rateLimit} from "express-rate-limit"
import helmet from 'helmet';
import { PORT } from './config/config.service';
import { AppError, globalErrorHandling } from './common/utils/globalErrorHandling';
import authRouter from './modules/auth/auth.controller';
import connectionDB from './DB/connectionDB';
import RedisService  from './DB/connectionRadis';
import userRouter from './modules/users/user.controller';
import { S3Service } from './common/service/s3.service';
import { pipeline } from 'stream/promises';
import { log } from 'console';
import notificationService from './common/service/notification.service';
import postRouter from './modules/posts/post.controller';
import commentRouter from './modules/comments/comment.controller';
import { GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLSchema, GraphQLString } from 'graphql';
import { GraphQLObjectType } from 'graphql';
import notificationRouter from './modules/notification/notification.controller';

const app = express();
const port = PORT;
const limiter = rateLimit({
    windowMs:60*5*1000,
    limit:20,
    message:{
        success:false,
        message:"too many request.....😒"
    }
})

const bootstrap = async()=>{

app.use(express.json(), cors() ,helmet() ,limiter);

await connectionDB();
await RedisService.connect();

app.get("/",(req:Request,res:Response,next:NextFunction)=>{
res.status(200).json({
    message:"hello on my socail app..........."
})
});

app.post("/send-notification",async (req:Request,res:Response,next:NextFunction)=>{
console.log(req.body);
await notificationService.sendNotification({
tokens:req.body.token,
data:{
    title:"hiiiiiiiiiiiii",
    body:"aya hagggggggggggaaaa"
}
})
});



app.use("/auth",authRouter);
app.use("/users",userRouter);
app.use("/posts",postRouter);
app.use("/comments",commentRouter);
app.use("/notications",notificationRouter);

// app.get("/upload",async (req:Request,res:Response,next:NextFunction)=>{
//     const {folderName}=req.query as {folderName:string}
//     const data= await new S3Service().getFiles(folderName)
//     res.status(200).json({data})
// });

//=================delete file
// app.get("/upload",async (req:Request,res:Response,next:NextFunction)=>{
//     const {key}=req.query as {key:string}
//     const data= await new S3Service().deleteFile(key)
//     res.status(200).json({data})
// });
//=================delete files
app.delete("/upload",async (req:Request,res:Response,next:NextFunction)=>{
    const {keys}=req.body as {keys:string[]}
    const data= await new S3Service().deleteFiles(keys)
    res.status(200).json({data})
});


app.get("/upload/pre-signed/*Path",async (req:Request,res:Response,next:NextFunction)=>{

    const {path} = req.params as {path:string[]};
    const Key = path.join("/")

    const {download}=req.query as {download:string}
    const url = await new S3Service().getSignedUrl({Key,download:download??undefined})

    res.status(200).json({url})
});



app.get("/upload/*Path",async (req:Request,res:Response,next:NextFunction)=>{

    const {path} = req.params as {path:string[]};
    console.log(path);
    const Key = path.join("/")

    const {download}=req.query

    const result = await new S3Service().getFile(Key);
    const Stream = result.Body as NodeJS.ReadableStream

    res.setHeader("content-type",result.ContentType!)
    res.setHeader("cross-orgin-resource-policy","cross-orgin")

    if(download && download == "true"){
    res.setHeader("content-Dispostion",`attachment;filename="${path.pop()}"`)
    }
    pipeline(Stream,res)
});





const users: {
  id: number;
  name: string;
  age: number;
  gender: string;
}[] = [];

const UserType = new GraphQLObjectType({
  name: "User",
  fields: {
    id: { type:new GraphQLNonNull(GraphQLInt) },
    name: { type:new GraphQLNonNull(GraphQLString) },
    age: { type:new GraphQLNonNull(GraphQLInt) },
    gender: { type:new GraphQLNonNull(GraphQLString) },
  },
});

const schema = new GraphQLSchema({
  query: new GraphQLObjectType({
    name: "Query",
    fields: {
      users: {
        type: new GraphQLList(UserType),
        resolve: () => {
          return users;
        },
      },
    },
  }),

  mutation: new GraphQLObjectType({
    name: "Mutation",
    fields: {
      createUser: {
        type: UserType,
        args: {
          id: { type: new GraphQLNonNull(GraphQLInt) },
          name: { type: new GraphQLNonNull(GraphQLString) },
          age: { type: new GraphQLNonNull(GraphQLInt) },
          gender: { type: new GraphQLNonNull(GraphQLString) },
        },

        resolve: (parent, args) => {
          const { id, name, age, gender } = args;

          const userExist = users.find((user) => user.id === id);

          if (userExist)
            throw new AppError("id already exist");

          users.push({ id, name, age, gender });

          return { id, name, age, gender };
        },
      },
    },
  }),
});





app.use("{/*demo}",(req:Request,res:Response,next:NextFunction)=>{
    throw new AppError(`URL:${req.originalUrl} with method:${req.method} not found`)
    // res.status(404).json({
    //     message:`URL:${req.originalUrl} with method:${req.method} not found`
    // })
});

app.use(globalErrorHandling)

app.listen(port,()=>{
    console.log(`social app port on ${port}  🤗😘!`);
    
});

}

export default bootstrap;