const zod=require("zod");
const optionalCoordinate = zod.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    return value;
}, zod.coerce.number().optional());

const complaintcreateSchema=zod.object({
    title:zod.string().trim().min(5),
    description:zod.string().trim().min(10),
    dept:zod.enum(["roads","water","waste","electricity","other"]),
    location:zod.object({
        city:zod.string().trim().min(2),
        lat : optionalCoordinate,
        lng : optionalCoordinate
    }),
    photo : zod.string().optional()
});
module.exports={complaintcreateSchema};
