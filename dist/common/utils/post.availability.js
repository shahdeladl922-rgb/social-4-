"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postAvailability = void 0;
const post_enum_1 = require("../enum/post.enum");
const postAvailability = (req) => {
    return [
        { availability: post_enum_1.AvailabilityEnum.public },
        { availability: post_enum_1.AvailabilityEnum.onlyMe, createdBy: req.user._id },
        { availability: post_enum_1.AvailabilityEnum.friends, createdBy: { $in: [...(req.user.friends || []), req.user._id] } },
        { tags: { $in: [req.user._id] } }
    ];
};
exports.postAvailability = postAvailability;
