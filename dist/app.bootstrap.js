"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const express_rate_limit_1 = require("express-rate-limit");
const helmet_1 = __importDefault(require("helmet"));
const config_service_1 = require("./config/config.service");
const globalErrorHandling_1 = require("./common/utils/globalErrorHandling");
const auth_controller_1 = __importDefault(require("./modules/auth/auth.controller"));
const connectionDB_1 = __importDefault(require("./DB/connectionDB"));
const connectionRadis_1 = __importDefault(require("./DB/connectionRadis"));
const user_controller_1 = __importDefault(require("./modules/users/user.controller"));
const s3_service_1 = require("./common/service/s3.service");
const promises_1 = require("stream/promises");
const notification_service_1 = __importDefault(require("./common/service/notification.service"));
const post_controller_1 = __importDefault(require("./modules/posts/post.controller"));
const comment_controller_1 = __importDefault(require("./modules/comments/comment.controller"));
const graphql_1 = require("graphql");
const graphql_2 = require("graphql");
const notification_controller_1 = __importDefault(require("./modules/notification/notification.controller"));
const app = (0, express_1.default)();
const port = config_service_1.PORT;
const limiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 60 * 5 * 1000,
    limit: 20,
    message: {
        success: false,
        message: "too many request.....😒"
    }
});
const bootstrap = async () => {
    app.use(express_1.default.json(), (0, cors_1.default)(), (0, helmet_1.default)(), limiter);
    await (0, connectionDB_1.default)();
    await connectionRadis_1.default.connect();
    app.get("/", (req, res, next) => {
        res.status(200).json({
            message: "hello on my socail app..........."
        });
    });
    app.post("/send-notification", async (req, res, next) => {
        console.log(req.body);
        await notification_service_1.default.sendNotification({
            tokens: req.body.token,
            data: {
                title: "hiiiiiiiiiiiii",
                body: "aya hagggggggggggaaaa"
            }
        });
    });
    app.use("/auth", auth_controller_1.default);
    app.use("/users", user_controller_1.default);
    app.use("/posts", post_controller_1.default);
    app.use("/comments", comment_controller_1.default);
    app.use("/notications", notification_controller_1.default);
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
    app.delete("/upload", async (req, res, next) => {
        const { keys } = req.body;
        const data = await new s3_service_1.S3Service().deleteFiles(keys);
        res.status(200).json({ data });
    });
    app.get("/upload/pre-signed/*Path", async (req, res, next) => {
        const { path } = req.params;
        const Key = path.join("/");
        const { download } = req.query;
        const url = await new s3_service_1.S3Service().getSignedUrl({ Key, download: download ?? undefined });
        res.status(200).json({ url });
    });
    app.get("/upload/*Path", async (req, res, next) => {
        const { path } = req.params;
        console.log(path);
        const Key = path.join("/");
        const { download } = req.query;
        const result = await new s3_service_1.S3Service().getFile(Key);
        const Stream = result.Body;
        res.setHeader("content-type", result.ContentType);
        res.setHeader("cross-orgin-resource-policy", "cross-orgin");
        if (download && download == "true") {
            res.setHeader("content-Dispostion", `attachment;filename="${path.pop()}"`);
        }
        (0, promises_1.pipeline)(Stream, res);
    });
    const users = [];
    const UserType = new graphql_2.GraphQLObjectType({
        name: "User",
        fields: {
            id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
            name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
            age: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
            gender: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
        },
    });
    const schema = new graphql_1.GraphQLSchema({
        query: new graphql_2.GraphQLObjectType({
            name: "Query",
            fields: {
                users: {
                    type: new graphql_1.GraphQLList(UserType),
                    resolve: () => {
                        return users;
                    },
                },
            },
        }),
        mutation: new graphql_2.GraphQLObjectType({
            name: "Mutation",
            fields: {
                createUser: {
                    type: UserType,
                    args: {
                        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
                        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
                        age: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
                        gender: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
                    },
                    resolve: (parent, args) => {
                        const { id, name, age, gender } = args;
                        const userExist = users.find((user) => user.id === id);
                        if (userExist)
                            throw new globalErrorHandling_1.AppError("id already exist");
                        users.push({ id, name, age, gender });
                        return { id, name, age, gender };
                    },
                },
            },
        }),
    });
    app.use("{/*demo}", (req, res, next) => {
        throw new globalErrorHandling_1.AppError(`URL:${req.originalUrl} with method:${req.method} not found`);
        // res.status(404).json({
        //     message:`URL:${req.originalUrl} with method:${req.method} not found`
        // })
    });
    app.use(globalErrorHandling_1.globalErrorHandling);
    app.listen(port, () => {
        console.log(`social app port on ${port}  🤗😘!`);
    });
};
exports.default = bootstrap;
