import z from "zod";
import {InquiryStatus} from "@/types/enums.ts";

// Inquiry
export const Inquiry = z.object({
    id: z.number().int(),
    houseId: z.number().int(),
    houseAddress: z.string(),
    areaName: z.string(),
    initiatorId: z.number().int(),
    initiatorFirstname: z.string(),
    initiatorAvatarId: z.string().nullable(),
    recipientId: z.number().int(),
    recipientFirstname: z.string(),
    recipientAvatarId: z.string().nullable(),
    status: z.enum(Object.values(InquiryStatus) as [string, ...string[]]),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
});
export type Inquiry = z.infer<typeof Inquiry>;

// InquiryInsert (opening message included)
export const InquiryInsertSchema = (t: (key: string) => string) => z.object({
    houseId: z.number().int(),
    recipientId: z.number().int(),
    content: z.string().min(1, t('messageIsRequired')).max(3000, t('messageMaxChars3000')),
});
export type InquiryInsert = z.infer<ReturnType<typeof InquiryInsertSchema>>;

// InquiryMessageInsert
export const InquiryMessageInsertSchema = (t: (key: string) => string) => z.object({
    content: z.string().min(1, t('messageIsRequired')).max(3000, t('messageMaxChars3000')),
});
export type InquiryMessageInsert = z.infer<ReturnType<typeof InquiryMessageInsertSchema>>;