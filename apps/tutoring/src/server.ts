import {createHomeworkCleanupWorker} from './features/homework/cleanup.js';
import {createAnnouncementEmailWorker} from './features/announcements/emailWorker.js';
import "./instrument.js";
import { app } from "./app.js";
import { config } from "./shared/config/index.js";
import {getServiceSupabaseClient} from './supabase.js';
import {MetaCloudService,HttpMetaCloudGateway,SupabaseMetaPortalQueueRepository} from './features/whatsapp-notifications/index.js';
import {createMetaPortalWorker} from './features/whatsapp-notifications/meta-portal-worker.js';
import {processPlatformLinkUpdates} from './shared/utils/platformLinkUpdates.js';

import {createAccountDeletionWorker} from './features/auth/accountDeletionWorker.js';
import {createAnnouncementWorker} from './features/announcements/worker.js';
import {createQuizAttemptWorker} from './shared/routes/quizAttemptWorker.js';

const server = app.listen(config.port, () => {
  console.log(`[Tutoring SaaS Backend] Server running on port ${config.port}`);
});

// Configure server timeouts to accommodate large file uploads (up to 100MB) on variable mobile networks
server.requestTimeout = 900000; // 15 minutes (matches Railway proxy max stream limit)
server.headersTimeout = 120000; // 2 minutes
server.keepAliveTimeout = 65000; // 65 seconds

if(config.nodeEnv==='production' && config.supabaseServiceRoleKey){
 const homeworkCleanup=createHomeworkCleanupWorker(getServiceSupabaseClient(),()=>console.warn('[Homework cleanup] Retained file reference for retry.'));
 const homeworkCleanupInterval=setInterval(()=>void homeworkCleanup.tick(),300_000);homeworkCleanupInterval.unref();
 server.once('close',()=>{homeworkCleanup.stop();clearInterval(homeworkCleanupInterval);});
 if(config.resendApiKey){const emailWorker=createAnnouncementEmailWorker(getServiceSupabaseClient());const emailInterval=setInterval(()=>void emailWorker.tick(),15000);emailInterval.unref();server.once('close',()=>{emailWorker.stop();clearInterval(emailInterval);});}
 const quizzes=createQuizAttemptWorker(getServiceSupabaseClient(),()=>console.warn('[Quiz attempts] Finalization deferred.'));
 const quizInterval=setInterval(()=>void quizzes.tick(),20_000);quizInterval.unref();
 server.once('close',()=>{quizzes.stop();clearInterval(quizInterval);});
 const deletion=createAccountDeletionWorker(getServiceSupabaseClient(),()=>console.warn('[Account cleanup] Will retry.'));
 const deletionInterval=setInterval(()=>void deletion.tick(),30_000);deletionInterval.unref();
 server.once('close',()=>{deletion.stop();clearInterval(deletionInterval);});
}

if(config.nodeEnv==='production' && config.meta.accessToken && config.meta.phoneNumberId && config.meta.wabaId && config.supabaseServiceRoleKey){
 const platformUpdates=createMetaPortalWorker({processScheduledQueue:()=>processPlatformLinkUpdates(getServiceSupabaseClient(),new HttpMetaCloudGateway(config.meta.phoneNumberId,config.meta.accessToken,config.meta.wabaId))},()=>console.warn('[Platform links] Update deferred.'));
 const platformInterval=setInterval(()=>void platformUpdates.tick(),60_000);platformInterval.unref();
 server.once('close',()=>{platformUpdates.stop();clearInterval(platformInterval);});
 const announcements=createAnnouncementWorker(getServiceSupabaseClient(),new HttpMetaCloudGateway(config.meta.phoneNumberId,config.meta.accessToken,config.meta.wabaId),()=>console.warn('[Announcements] Processing deferred.'));
 const announcementInterval=setInterval(()=>void announcements.tick(),15_000);announcementInterval.unref();
 server.once('close',()=>{announcements.stop();clearInterval(announcementInterval);});
 const worker=createMetaPortalWorker(new MetaCloudService(new SupabaseMetaPortalQueueRepository(getServiceSupabaseClient()),new HttpMetaCloudGateway(config.meta.phoneNumberId,config.meta.accessToken,config.meta.wabaId),config.meta.dailyLimit),()=>console.warn('[Meta portal queue] Processing deferred; will check again.'));
 const interval=setInterval(()=>void worker.tick(),30*1000);interval.unref();
 const initial=setTimeout(()=>void worker.tick(),5*1000);initial.unref();
 server.once('close',()=>{worker.stop();clearInterval(interval);clearTimeout(initial);});
}

export default server;
