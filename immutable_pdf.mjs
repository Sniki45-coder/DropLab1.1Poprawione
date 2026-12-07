import {createHash} from 'node:crypto';
export const MAX_FINAL_PDF_BYTES=8*1024*1024;
export const pdfHash=pdf=>createHash('sha256').update(pdf).digest('hex');
export function verifyPDF(pdf){if(!Buffer.isBuffer(pdf)||pdf.length<10||pdf.length>MAX_FINAL_PDF_BYTES||pdf.subarray(0,5).toString()!=='%PDF-')throw Error('FINAL_PDF_INVALID_OR_TOO_LARGE');return pdf;}
export async function loadFinalPDF(platform,user,project){
 const row=await platform.rpc('dl_get_final_pdf',{p_user:user,p_project:project});
 if(row===null)return null;
 if(!row||typeof row.pdf!=='string'||row.pdf.replace(/\s/g,'').length>Math.ceil(MAX_FINAL_PDF_BYTES/3)*4)throw Error('FINAL_PDF_STORAGE_INVALID');
 const pdf=verifyPDF(Buffer.from(row.pdf,'base64'));
 if(pdfHash(pdf)!==row.sha256||pdf.length!==row.bytes)throw Error('FINAL_PDF_STORAGE_HASH_MISMATCH');return pdf;
}
export async function commitFinalPDF(platform,{user,project,revision,lease,snapshot,pdf,verdict}){
 verifyPDF(pdf);
 if(lease.lost||verdict?.version!==1||verdict.approved!==true||verdict.decision!=='accept'||verdict.issues?.length!==0)throw Error('FINAL_PDF_NOT_APPROVED');
 const result=await platform.rpc('dl_commit_final_pdf',{p_user:user,p_project:project,p_revision:revision,p_token:lease.token,p_snapshot:snapshot,p_pdf:pdf.toString('base64'),p_sha256:pdfHash(pdf),p_verdict:verdict});
 if(result!==true)throw Error('FINAL_PDF_COMMIT_CONFLICT');return pdf;
}
