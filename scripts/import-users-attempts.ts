import fs from 'fs';
import path from 'path';

export const IMPORTED_USERS = [
  {
    "name": "AksOfNight1",
    "username": "aksofnight1",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "passwordHash": "Sona21",
    "totalAttempts": 1,
    "id": "user-1786779769766",
    "createdAt": "2026-08-15T07:42:49.766Z",
    "role": "STUDENT",
    "status": "active"
  },
  {
    "createdAt": "2026-10-09T07:08:20.036Z",
    "id": "user-1791529700036-6wlh4",
    "totalAttempts": 1,
    "isActive": true,
    "passwordHash": "Snapd@01",
    "username": "snap1",
    "approvedBy": "aksofnight",
    "name": "Soheb",
    "lastEvaluationAt": "2026-10-20T07:22:53.355Z",
    "extraEvaluationCredits": 0,
    "role": "STUDENT",
    "status": "active",
    "approvedAt": "2026-10-09T07:08:48.848Z"
  },
  {
    "approvedAt": "2026-10-10T09:00:24.306Z",
    "approvedBy": "aksofnight",
    "isActive": true,
    "status": "active",
    "totalAttempts": 0,
    "username": "riya2026",
    "role": "STUDENT",
    "name": "Riya Srivastava",
    "passwordHash": "102938",
    "extraEvaluationCredits": 0,
    "createdAt": "2026-10-09T08:30:19.279Z",
    "id": "user-1791534619279-z9t98"
  },
  {
    "totalAttempts": 0,
    "status": "active",
    "extraEvaluationCredits": 0,
    "approvedBy": "aksofnight",
    "role": "STUDENT",
    "approvedAt": "2026-10-10T09:00:41.022Z",
    "username": "arvivekpati",
    "passwordHash": "Vivek@rbi",
    "isActive": true,
    "name": "Vivek",
    "id": "user-1791604465208-bsv0u",
    "createdAt": "2026-10-10T03:54:25.208Z"
  },
  {
    "totalAttempts": 0,
    "name": "HARI",
    "createdAt": "2026-10-20T04:38:59.584Z",
    "id": "user-1792471139584-7ks2b",
    "passwordHash": "Hari@2026#",
    "approvedAt": "2026-10-20T07:16:02.424Z",
    "approvedBy": "aksofnight",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "status": "active",
    "role": "STUDENT",
    "username": "hari007"
  },
  {
    "createdAt": "2026-10-20T04:49:17.763Z",
    "username": "nid123",
    "passwordHash": "110029@@",
    "isActive": true,
    "role": "STUDENT",
    "name": "Nidhi",
    "totalAttempts": 0,
    "extraEvaluationCredits": 0,
    "status": "active",
    "approvedBy": "aksofnight",
    "id": "user-1792471757763-q5gcq",
    "approvedAt": "2026-10-20T07:16:04.700Z"
  },
  {
    "name": "Nachiket",
    "lastEvaluationAt": "2026-10-20T08:56:29.520Z",
    "createdAt": "2026-10-20T05:48:51.614Z",
    "role": "STUDENT",
    "approvedAt": "2026-10-20T07:16:07.728Z",
    "totalAttempts": 17,
    "passwordHash": "Pranali@123",
    "status": "active",
    "extraEvaluationCredits": 0,
    "id": "user-1792475331614-7tgz3",
    "username": "nachiket18",
    "isActive": true,
    "approvedBy": "aksofnight"
  },
  {
    "totalAttempts": 2,
    "role": "STUDENT",
    "isActive": true,
    "status": "active",
    "passwordHash": "Nc@1500",
    "username": "nachiketa@1500",
    "createdAt": "2026-10-20T06:03:21.430Z",
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-20T07:16:09.726Z",
    "id": "user-1792476201430-uu0ih",
    "name": "Nachiketa",
    "extraEvaluationCredits": 0
  },
  {
    "isActive": true,
    "passwordHash": "890890",
    "totalAttempts": 0,
    "name": "Prachi Raghuwanshi",
    "username": "@prachi_raghu",
    "status": "active",
    "approvedAt": "2026-10-20T07:47:19.975Z",
    "extraEvaluationCredits": 0,
    "approvedBy": "aksofnight",
    "id": "user-1792481954374-3c95j",
    "createdAt": "2026-10-20T07:39:14.374Z",
    "role": "STUDENT"
  },
  {
    "approvedAt": "2026-10-20T07:54:26.073Z",
    "approvedBy": "aksofnight",
    "name": "Sushant kumar",
    "passwordHash": "Sushant@2001",
    "role": "STUDENT",
    "id": "user-1792482809979-llowt",
    "isActive": true,
    "createdAt": "2026-10-20T07:53:29.979Z",
    "extraEvaluationCredits": 0,
    "username": "sushant@1",
    "status": "active",
    "totalAttempts": 0
  },
  {
    "username": "mridusmita05",
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-20T09:18:35.409Z",
    "totalAttempts": 0,
    "role": "STUDENT",
    "isActive": true,
    "createdAt": "2026-10-20T08:38:32.326Z",
    "passwordHash": "dasmoulee",
    "status": "active",
    "name": "Mridusmita Das",
    "id": "user-1792485512326-la6rj",
    "extraEvaluationCredits": 0
  },
  {
    "username": "priyanka2026",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "id": "user-1792488768375-n1yfc",
    "name": "Priyanka nagar",
    "createdAt": "2026-10-20T09:32:48.375Z",
    "totalAttempts": 0,
    "passwordHash": "Pdnagar@220296",
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-20T09:45:56.516Z",
    "role": "STUDENT",
    "status": "active"
  },
  {
    "extraEvaluationCredits": 0,
    "approvedBy": "aksofnight",
    "name": "Mukul anand gupta",
    "approvedAt": "2026-10-20T13:25:46.374Z",
    "username": "specter78",
    "totalAttempts": 0,
    "passwordHash": "Mukul78",
    "isActive": true,
    "id": "user-1792495907697-ivik7",
    "role": "STUDENT",
    "status": "active",
    "createdAt": "2026-10-20T11:31:47.697Z"
  },
  {
    "extraEvaluationCredits": 0,
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-21T04:40:35.807Z",
    "name": "Khushi pathak",
    "username": "khuship123",
    "totalAttempts": 0,
    "isActive": true,
    "passwordHash": "Ashok@123456",
    "id": "user-1792515251323-jq98r",
    "role": "STUDENT",
    "status": "active",
    "createdAt": "2026-10-20T16:54:11.323Z"
  },
  {
    "createdAt": "2026-10-21T02:15:38.751Z",
    "name": "Garima",
    "id": "user-1792548938751-tslv3",
    "status": "active",
    "passwordHash": "Descriptive@29",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "totalAttempts": 0,
    "role": "STUDENT",
    "approvedAt": "2026-10-21T04:40:38.318Z",
    "username": "@g_aggarwal",
    "approvedBy": "aksofnight"
  },
  {
    "createdAt": "2026-10-21T02:36:27.489Z",
    "extraEvaluationCredits": 0,
    "passwordHash": "Lula Chamakdaar",
    "role": "STUDENT",
    "status": "active",
    "id": "user-1792550187489-733z6",
    "username": "lulachamakdaar",
    "name": "Lula Chamakdaar",
    "totalAttempts": 0,
    "isActive": true,
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-21T04:40:41.123Z"
  },
  {
    "createdAt": "2026-10-21T02:59:23.509Z",
    "role": "STUDENT",
    "isActive": true,
    "approvedAt": "2026-10-21T04:40:43.638Z",
    "approvedBy": "aksofnight",
    "totalAttempts": 0,
    "id": "user-1792551563509-bul4f",
    "username": "aman2025yadav",
    "passwordHash": "aman2026yadav",
    "status": "active",
    "extraEvaluationCredits": 0,
    "name": "AMAN YADAV"
  },
  {
    "passwordHash": "Mrutyu@7609",
    "extraEvaluationCredits": 0,
    "name": "M Panigrahi",
    "isActive": true,
    "id": "user-1792562287946-ojl0x",
    "username": "johnwick1234",
    "status": "active",
    "approvedAt": "2026-10-21T06:28:23.336Z",
    "approvedBy": "aksofnight",
    "createdAt": "2026-10-21T05:58:07.946Z",
    "totalAttempts": 0,
    "role": "STUDENT"
  },
  {
    "passwordHash": "prasad",
    "totalAttempts": 0,
    "createdAt": "2026-10-21T05:59:53.092Z",
    "extraEvaluationCredits": 0,
    "status": "active",
    "role": "STUDENT",
    "id": "user-1792562393092-xgrw6",
    "username": "prasad",
    "name": "Prasad",
    "isActive": true,
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-21T06:28:26.163Z"
  },
  {
    "extraEvaluationCredits": 0,
    "createdAt": "2026-10-21T06:29:45.777Z",
    "approvedAt": "2026-10-21T08:29:18.005Z",
    "approvedBy": "aksofnight",
    "role": "STUDENT",
    "totalAttempts": 0,
    "status": "active",
    "passwordHash": "pari@18",
    "username": "paritripathi",
    "isActive": true,
    "name": "Pari R",
    "id": "user-1792564185777-808h0"
  },
  {
    "username": "anuprsad",
    "status": "active",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "totalAttempts": 0,
    "approvedBy": "aksofnight",
    "name": "Anu",
    "approvedAt": "2026-10-22T02:48:23.340Z",
    "id": "user-1792636896630-squcd",
    "passwordHash": "123456",
    "role": "STUDENT",
    "createdAt": "2026-10-22T02:41:36.630Z"
  },
  {
    "name": "AYUSHI",
    "totalAttempts": 5,
    "username": "ayushi00",
    "approvedAt": "2026-10-22T13:25:03.086Z",
    "approvedBy": "aksofnight",
    "passwordHash": "NAGAR50",
    "createdAt": "2026-10-22T12:31:04.774Z",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "role": "STUDENT",
    "status": "active",
    "id": "user-1792672264774-zksch"
  },
  {
    "id": "user-1792696798753-w493r",
    "username": "joshi",
    "extraEvaluationCredits": 0,
    "role": "STUDENT",
    "status": "active",
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-23T08:19:28.675Z",
    "isActive": true,
    "passwordHash": "Vajrjoshi",
    "createdAt": "2026-10-22T19:19:58.753Z",
    "name": "Joshi",
    "totalAttempts": 0
  },
  {
    "status": "active",
    "role": "STUDENT",
    "totalAttempts": 0,
    "isActive": true,
    "id": "user-1792733279564-rnikt",
    "extraEvaluationCredits": 0,
    "createdAt": "2026-10-23T05:27:59.564Z",
    "name": "Sushant Jambwale",
    "approvedAt": "2026-10-23T08:19:31.406Z",
    "approvedBy": "aksofnight",
    "username": "sushant",
    "passwordHash": "sushant"
  },
  {
    "approvedAt": "2026-10-24T04:38:50.577Z",
    "approvedBy": "aksofnight",
    "id": "user-1792780745303-2xt7s",
    "createdAt": "2026-10-23T18:39:05.303Z",
    "username": "avi",
    "name": "avinash",
    "passwordHash": "aviavinash",
    "isActive": true,
    "totalAttempts": 0,
    "role": "STUDENT",
    "status": "active",
    "extraEvaluationCredits": 0
  },
  {
    "name": "dip",
    "createdAt": "2026-10-24T02:19:49.172Z",
    "id": "user-1792808389172-7esjz",
    "extraEvaluationCredits": 0,
    "approvedAt": "2026-10-24T04:38:53.149Z",
    "approvedBy": "aksofnight",
    "status": "active",
    "totalAttempts": 0,
    "username": "dip",
    "role": "STUDENT",
    "passwordHash": "dip@98",
    "isActive": true
  },
  {
    "passwordHash": "Gh9FrRCEhF82yjG",
    "username": "amaltony",
    "extraEvaluationCredits": 0,
    "status": "active",
    "totalAttempts": 0,
    "createdAt": "2026-10-24T07:37:12.964Z",
    "isActive": true,
    "id": "user-1792827432964-z3fv9",
    "name": "Amal Tony",
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-24T09:04:51.021Z",
    "role": "STUDENT"
  },
  {
    "createdAt": "2026-10-24T11:36:27.559Z",
    "role": "STUDENT",
    "id": "user-1792841787559-knq85",
    "passwordHash": "Test@2026",
    "name": "AJ",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "totalAttempts": 2,
    "approvedAt": "2026-10-24T13:25:43.436Z",
    "approvedBy": "aksofnight",
    "status": "active",
    "username": "aj3107"
  },
  {
    "extraEvaluationCredits": 0,
    "createdAt": "2026-10-24T14:06:21.017Z",
    "name": "Sunil Kumar",
    "isActive": true,
    "id": "user-1792850781017-jfa5g",
    "passwordHash": "k:eUxGHqj32UZwR",
    "username": "sunil8899s",
    "approvedAt": "2026-10-24T14:15:01.495Z",
    "approvedBy": "aksofnight",
    "role": "STUDENT",
    "totalAttempts": 0,
    "status": "active"
  },
  {
    "role": "STUDENT",
    "id": "user-1792855441253-al15z",
    "extraEvaluationCredits": 0,
    "createdAt": "2026-10-24T15:24:01.253Z",
    "totalAttempts": 0,
    "passwordHash": "Pritam#001",
    "isActive": true,
    "status": "active",
    "approvedAt": "2026-10-24T16:08:32.104Z",
    "approvedBy": "aksofnight",
    "username": "pritam01",
    "name": "Pritam"
  },
  {
    "createdAt": "2026-10-25T09:47:54.109Z",
    "status": "active",
    "totalAttempts": 0,
    "role": "STUDENT",
    "name": "Prakash Sha",
    "username": "prakash767",
    "passwordHash": "Prakash@767",
    "id": "user-1792921674108-3bp2s",
    "isActive": true,
    "approvedAt": "2026-10-25T11:31:22.454Z",
    "extraEvaluationCredits": 0,
    "approvedBy": "aksofnight"
  },
  {
    "role": "STUDENT",
    "approvedBy": "aksofnight",
    "passwordHash": "lucknow32",
    "approvedAt": "2026-10-25T12:29:22.712Z",
    "status": "active",
    "username": "vinay009",
    "id": "user-1792930803380-0svuk",
    "totalAttempts": 3,
    "name": "Vinay Pandey",
    "createdAt": "2026-10-25T12:20:03.380Z",
    "extraEvaluationCredits": 0,
    "isActive": true
  },
  {
    "createdAt": "2026-10-27T08:59:10.096Z",
    "isActive": true,
    "passwordHash": "Sahil#065",
    "role": "STUDENT",
    "username": "sahil065",
    "name": "Sahil Raj Ghosh",
    "status": "active",
    "totalAttempts": 0,
    "extraEvaluationCredits": 0,
    "approvedAt": "2026-10-27T11:35:07.138Z",
    "id": "user-1793091550096-3lcxl",
    "approvedBy": "aksofnight"
  },
  {
    "totalAttempts": 0,
    "extraEvaluationCredits": 0,
    "role": "STUDENT",
    "status": "active",
    "id": "user-1793104882716-4soqn",
    "isActive": true,
    "name": "Riya Verma",
    "createdAt": "2026-10-27T12:41:22.716Z",
    "approvedAt": "2026-10-27T12:44:30.990Z",
    "approvedBy": "aksofnight",
    "username": "riya23",
    "passwordHash": "qwerty11"
  },
  {
    "isActive": true,
    "approvedAt": "2026-10-27T14:52:57.548Z",
    "id": "user-1793112613599-b4kgj",
    "createdAt": "2026-10-27T14:50:13.599Z",
    "approvedBy": "aksofnight",
    "name": "Himanshu mishra",
    "username": "himansh_2025",
    "extraEvaluationCredits": 0,
    "status": "active",
    "role": "STUDENT",
    "totalAttempts": 0,
    "passwordHash": "himansh"
  },
  {
    "username": "qwerty",
    "id": "user-1793294805427-9p0w5",
    "extraEvaluationCredits": 0,
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-29T17:29:35.916Z",
    "role": "STUDENT",
    "isActive": true,
    "status": "active",
    "passwordHash": "123456",
    "totalAttempts": 0,
    "name": "Infico",
    "createdAt": "2026-10-29T17:26:45.427Z"
  },
  {
    "status": "active",
    "isActive": true,
    "passwordHash": "Qwerty13",
    "role": "STUDENT",
    "createdAt": "2026-10-29T17:27:48.334Z",
    "username": "shubham_13",
    "totalAttempts": 0,
    "id": "user-1793294868334-tuzof",
    "name": "Shubham",
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-29T17:29:41.604Z",
    "extraEvaluationCredits": 0
  },
  {
    "passwordHash": "qC}Z$$;rtZ':6xR",
    "role": "STUDENT",
    "extraEvaluationCredits": 0,
    "name": "Conq",
    "status": "active",
    "totalAttempts": 1,
    "username": "conq1",
    "id": "user-1793294878608-b0aqw",
    "createdAt": "2026-10-29T17:27:58.608Z",
    "isActive": true,
    "approvedAt": "2026-10-29T17:29:48.787Z",
    "approvedBy": "aksofnight"
  },
  {
    "approvedAt": "2026-10-29T17:32:44.602Z",
    "approvedBy": "aksofnight",
    "isActive": true,
    "role": "STUDENT",
    "status": "active",
    "id": "user-1793295127513-x51h9",
    "username": "crimson",
    "totalAttempts": 0,
    "name": "SS",
    "passwordHash": "Ss@162536",
    "createdAt": "2026-10-29T17:32:07.513Z",
    "extraEvaluationCredits": 0
  },
  {
    "role": "STUDENT",
    "isActive": true,
    "status": "active",
    "id": "user-1793295766492-ktw7m",
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-30T03:58:01.900Z",
    "username": "ankitkumarthakur12@gmail.com",
    "name": "Ankit kumar",
    "passwordHash": "Ankit@7512",
    "totalAttempts": 0,
    "extraEvaluationCredits": 0,
    "createdAt": "2026-10-29T17:42:46.492Z"
  },
  {
    "isActive": true,
    "id": "user-1793299337256-67to4",
    "totalAttempts": 0,
    "role": "STUDENT",
    "extraEvaluationCredits": 0,
    "approvedAt": "2026-10-30T03:58:05.560Z",
    "createdAt": "2026-10-29T18:42:17.256Z",
    "username": "kapil2027",
    "approvedBy": "aksofnight",
    "name": "Kapil",
    "passwordHash": "Rbi2027",
    "status": "active"
  },
  {
    "isActive": true,
    "status": "active",
    "totalAttempts": 0,
    "id": "user-1793333516595-vm487",
    "role": "STUDENT",
    "username": "desalechetan2000@gmail.com",
    "createdAt": "2026-10-30T04:11:56.595Z",
    "extraEvaluationCredits": 0,
    "name": "Chetan Sanjay Desale",
    "passwordHash": "123456",
    "approvedAt": "2026-10-30T04:24:48.481Z",
    "approvedBy": "aksofnight"
  },
  {
    "extraEvaluationCredits": 0,
    "name": "Sargam",
    "createdAt": "2026-10-30T14:21:13.625Z",
    "id": "user-1793370073625-a5ob3",
    "isActive": true,
    "passwordHash": "Sargam@2508",
    "status": "active",
    "approvedAt": "2026-10-30T14:22:43.746Z",
    "totalAttempts": 1,
    "role": "STUDENT",
    "approvedBy": "aksofnight",
    "username": "krisargam1202@gmail.com"
  },
  {
    "createdAt": "2026-10-31T07:23:27.325Z",
    "name": "ABHISHEK SRIVASTAVA",
    "totalAttempts": 0,
    "passwordHash": "Abhishek@123",
    "id": "user-1793431407325-oqdy5",
    "status": "active",
    "isActive": true,
    "extraEvaluationCredits": 0,
    "role": "STUDENT",
    "username": "abhishekkumarsrivastava3330@gmail.com",
    "approvedAt": "2026-10-31T09:45:23.074Z",
    "approvedBy": "aksofnight"
  },
  {
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-31T11:36:37.287Z",
    "name": "Varun",
    "id": "user-1793445987190-fvipj",
    "totalAttempts": 0,
    "role": "STUDENT",
    "status": "active",
    "passwordHash": "Asdf241219!",
    "username": "v19",
    "createdAt": "2026-10-31T11:26:27.190Z",
    "isActive": true,
    "extraEvaluationCredits": 0
  },
  {
    "approvedBy": "aksofnight",
    "extraEvaluationCredits": 0,
    "isActive": true,
    "approvedAt": "2026-10-31T11:47:25.355Z",
    "id": "user-1793447152434-0tur2",
    "role": "STUDENT",
    "username": "sharma",
    "status": "active",
    "createdAt": "2026-10-31T11:45:52.434Z",
    "name": "Allena",
    "totalAttempts": 0,
    "passwordHash": "Allena16102001"
  },
  {
    "approvedBy": "aksofnight",
    "approvedAt": "2026-10-31T12:21:10.980Z",
    "id": "user-1793448417091-a9im6",
    "name": "NIck",
    "passwordHash": "nevergiveup@24",
    "createdAt": "2026-10-31T12:06:57.091Z",
    "status": "active",
    "extraEvaluationCredits": 0,
    "username": "nik",
    "totalAttempts": 0,
    "role": "STUDENT",
    "isActive": true
  },
  {
    "passwordHash": "Vineet@123",
    "name": "Vineet",
    "isActive": true,
    "createdAt": "2026-10-31T13:42:23.596Z",
    "extraEvaluationCredits": 0,
    "totalAttempts": 0,
    "username": "vinniv246",
    "id": "user-1793454143596-styzx",
    "approvedAt": "2026-10-31T13:48:11.723Z",
    "approvedBy": "aksofnight",
    "role": "STUDENT",
    "status": "active"
  },
  {
    "name": "Eknath",
    "username": "eknath45",
    "createdAt": "2026-10-31T13:46:30.930Z",
    "isActive": true,
    "approvedAt": "2026-10-31T13:48:16.864Z",
    "approvedBy": "aksofnight",
    "passwordHash": "Eknath45",
    "extraEvaluationCredits": 0,
    "totalAttempts": 0,
    "status": "active",
    "id": "user-1793454390930-rf04b",
    "role": "STUDENT"
  },
  {
    "username": "harsh123",
    "approvedAt": "2026-10-31T13:48:22.647Z",
    "passwordHash": "harsh@123",
    "approvedBy": "aksofnight",
    "name": "Harsh",
    "id": "user-1793495330263-6u844",
    "createdAt": "2026-11-01T01:08:50.263Z",
    "isActive": true,
    "status": "active",
    "totalAttempts": 0,
    "role": "STUDENT",
    "extraEvaluationCredits": 0
  },
  {
    "createdAt": "2026-01-10T10:00:00Z",
    "passwordHash": "Chhotu@191141sn",
    "totalAttempts": 0,
    "role": "ADMIN",
    "id": "user-admin",
    "name": "System Administrator",
    "extraEvaluationCredits": 0,
    "username": "aksofnight",
    "isActive": true,
    "status": "active",
    "lastEvaluationAt": "2026-08-15T14:59:14.497Z"
  },
  {
    "createdAt": "2026-06-30T00:00:00Z",
    "username": "new2026",
    "role": "STUDENT",
    "lastEvaluationAt": "2026-10-10T08:50:07.168Z",
    "totalAttempts": 0,
    "isActive": true,
    "status": "active",
    "id": "user-demo",
    "passwordHash": "2026rbi",
    "name": "Demo Candidate",
    "extraEvaluationCredits": 23
  }
];

export const IMPORTED_ATTEMPTS = [
  {
    "id": "attempt-1793414812692",
    "userId": "user-1793370073625-a5ob3",
    "studentName": "Sargam",
    "submittedAt": "2026-10-31T02:46:52.692Z",
    "wpm": 16,
    "tag": "ESI",
    "attemptType": "standard",
    "marks": 15,
    "sessionId": "sess-1793412932589-u0twm",
    "timeTakenSeconds": 1800,
    "counted": true,
    "clientMeta": {
      "maxSingleInsertChars": 1,
      "trackedDeltaLength": 3121,
      "dropEvents": 0,
      "focusLossCount": 0,
      "pasteAttempts": 0
    },
    "wordCount": 481,
    "question": "“Organising is considered the backbone of effective management.”Discuss the process of organising and explain its importance in achieving organisational objectives. In the context of banking and financial institutions, analyse the major challenges faced while organising and suggest suitable measures to overcome them.",
    "answer": "Organising is considered the backbone of effective management. According to Theo Haiman, \" Organising is the process of defining the work and dividing the work into smaller jobs and establishing a authority-responsibility relationship.\" Organising is the second function of management after planning that executes the decisions and plans made by the top level management in the planning stage. It involves division of work into small job roles and delegating the authority and responsiblity to the subordinates.\nThe process of organising involves four major steps which are as follows-\n- Identification and division of work: At first, the work to be done is identified and divided into small job roles. As as example, the objective and plan made by the organisation to increase the sales of smartphones by 50 percent, herein the work is further identified as increasing the number of workers and their productivity to be increased. The raw material production is to be increased. Thereafter the sales should be increased and the advertising is to be improved.\n- Departmentalisation- Then, the work is put under various departments under different department heads. Like in the above example, the different departments that are formed are production, sales, advertising and others.\n- Assigning job roles- The job roles are assigned to different employees based on their skills and ability to perform the work. Like in the above example, the employees skilled in technical skills can put given roles under production department and the ones specialized in advertising can be given work related to advertisement of smatphones through various channels.\n- Establishing clear reporting lines- The final step is to establish clear lines of who is to receive order from whom and who he is supposed to report. Like, the workers in the factory shall report and take orders from their manager under production.\nThis process of organising has a lot of importance in an enterprise which can be understood through the following points-\nI. Specialization of work- The division of work and assignment based on the skills of employees creates specialization in the organization. The repititive performance of same work by an individual makes him expert in his work.\nII. Adaptation to change- Organising makes the enterprise adaptable to any change in future.\nIII. Expanision and growth of organisation- The systematic division and organising of work makes the organisation open for expansion and growth in the long run.\nIV. Reduction of wasteful activities and no duplication of work- The organising and assigning of work to individuals reduces the time wasted in uncessary discussions and duplication of work.\nHowever, there are certain challenges in the process of organising like-\n- Conflict during the division of work\n- Misunderstanding between superior and subordinates\n- Departments comparing themselves with each other\nThese challenges can be overcome by creating a body for jurisdication of such conflicts in the organisation. Despite such challenges, organising plays a huge role in the growth and expansion of an organisation. "
  },
  {
    "id": "attempt-1793381515648",
    "userId": "user-1792672264774-zksch",
    "studentName": "AYUSHI",
    "submittedAt": "2026-10-30T17:31:55.648Z",
    "wpm": 18,
    "wordCount": 328,
    "sessionId": "sess-1793380382934-2oa3z",
    "timeTakenSeconds": 1077,
    "marks": 10,
    "attemptType": "standard",
    "counted": true,
    "tag": "ESI",
    "clientMeta": {
      "maxSingleInsertChars": 1,
      "trackedDeltaLength": 2070,
      "dropEvents": 0,
      "pasteAttempts": 0,
      "focusLossCount": 0
    },
    "question": "Discuss the challenges faced by Indian agriculture in the context of climate change and suggest adaptation strategies.",
    "answer": "Climate change refers to long-term shift in temperature and weather pattern. This increase in climate change causes intense drought, water scarcity, rising sea levels, flooding, mealting of polar ice , catastropic stroms and declining biodiversity. In India the main sector which faces major challenges due to chilate change is agricutre sector. here are some of the challenges faced by indian agriculture due to climate change- 1) UNCERTAIN WEATHER PATTERN - Agricuture is a sector which is heavely dependend on weather for it's most of process and decisions. When the weather is uncertain a farmer faces loss in crop due to excess rain or heat . 2) Scarcity of water - These unceratin weather pattern have caused in declining level of freash water in ground which is an essentail element for agricultre process. A farmer faces challenges due to this scarcity of water . 3) Degrading soil condition - due to excessive rise in temprature and use to extencive method which harms the live bacteria and microbs present in soil the fertility of soil decrese which ultimatly cause loss in crop. suggestion to adapt staratgies to minimise the challenges caused by climate change - 1) improved weather apps - Their should be efforts made in improving advanceing weather app for accurate forcasting for a long period of time. this helps farmer in getting idea and make plans accordingly. 2) Advanced irrigation technique- farmer should try to use advance irrigation method to efficienty use to limited waetr avaalible without wasting it. 3) addoption of sustainable practices - farmers should addopt sustainable practices in agricutre to minitage harm caused to land and environment. This will not only help in improving soil condition and envionmnet but will conrtibute in mitigate climate change for future. IN conclution climate change is a condition which is caused by human due to their negligence and personal benifit and it should be cured by eliminating the same pratcis that caused it and addopting sustainable one. It is not only a farmers duity but socilty as whole. "
  },
  {
    "id": "attempt-1793380302048",
    "userId": "user-1792672264774-zksch",
    "studentName": "AYUSHI",
    "submittedAt": "2026-10-30T17:11:42.048Z",
    "counted": false,
    "attemptType": "standard",
    "clientMeta": {
      "dropEvents": 0,
      "focusLossCount": 2,
      "maxSingleInsertChars": 1,
      "pasteAttempts": 0,
      "trackedDeltaLength": 2392
    },
    "timeTakenSeconds": 1649,
    "wordCount": 374,
    "tag": "ESI",
    "sessionId": "sess-1793378579896-fznj6",
    "marks": 10,
    "wpm": 14,
    "question": "Discuss the challenges faced by Indian agriculture in the context of climate change and suggest adaptation strategies.",
    "answer": "Climate change refers to long-term shifts in temperature & weather patterns. The main causes of climate change are variation in the solar cycle and various human activites like burning fossil fuels. These persistant activities have led to increase in clime change causing intense drought, water scarcity, rising sea level flooding etc. although climate change effects all the sector in some way but it's main setback are often faced in agricultre sector. here are some of the challenges faced in agriculture in indian context . 1- UNCERTAIN WEATHER PATTERNS - The main effect of climate change is shoft in weather patterns and agriculture is a sector which is heavely dependent on weather for it's cultivation and mainy other process. These uncertain pattern have caused distress and loss to mainy indian farmers in recent decads. 2 - INCREASE IN NATURAL DISASTERS  - The climate change has caused increase in nature disasters which has caused loss to many farmers and traders . Natural disaster casuses a great amount of loss to infrasturcture, agriculture crops and livestocks. 3)scarcity of water - due to rising temerature caused by climate change the water level of groud have decresed and certain area have seen decreaing water level over years .water is an intregal part of agriculture and scarcity of water increase challanges for farmers .  In order to mitigate losses due to climate change certain adaptation strategies can be used - 1) ADVANCED WEATHER APP - Improving and advancing weather app for more accurate forcasting can help in mitigate sudden loss to the farmers. 2) subsidies to farmer - The govenment should provide subsidies in order to resotre the loss caused due to natural disasters. 3) efficient irrigation technology - An improved and advanced irrigation method can help in cultivating crop in drought area caused by climate change. 4) Educating farmers - Allthough it's farmer who suffer loss due to climate change but it is also them who have contributed to increase in climate change along with others so it's important to educate famrer to perform practices which are sustainable and doesn't harm environment. In conclution we can mitigate the risk, challanges faced by chile change if we start addopting practices which help in decresing the climate change and it's not only important for agriculture but also for human socitiy and overall earth environment. "
  },
  {
    "id": "test-free-attempt-1",
    "userId": "user-1786779769766",
    "studentName": "AksOfNight1",
    "marks": 10,
    "answer": "This is a valid answer written to verify that the auto-block mechanism is completely removed and all candidates can practice freely without restrictions.",
    "attemptType": "standard",
    "wpm": 30,
    "counted": false,
    "question": "General test question to verify platform access",
    "wordCount": 23,
    "submittedAt": "2026-10-30T15:07:00.000Z",
    "tag": "ESI",
    "timeTakenSeconds": 45
  },
  {
    "id": "attempt-1793296058562",
    "userId": "user-1793294878608-b0aqw",
    "studentName": "Conq",
    "submittedAt": "2026-10-29T17:47:38.562Z",
    "attemptType": "precis",
    "passageWordCount": 226,
    "passageTitle": "Statistical Modernization and the New National Accounts Architecture",
    "passageSource": "library",
    "precisMaxWords": 83,
    "precisTargetWords": 75,
    "precisMinWords": 67,
    "counted": false,
    "wpm": 6,
    "sessionId": "sess-1793295221680-u2p02",
    "copiedPercentage": 0,
    "tag": "Precis (Economy)",
    "wordCount": 75,
    "timeTakenSeconds": 797,
    "question": "Write a précis of the following passage in about 75 words (allowed band: 67 to 83 words). Provide an appropriate title.",
    "copiedWordsCount": 0,
    "clientMeta": {
      "pasteAttempts": 0,
      "maxSingleInsertChars": 1,
      "trackedDeltaLength": 553,
      "focusLossCount": 0,
      "dropEvents": 0
    },
    "marks": 30,
    "copiedPhrases": [],
    "passageText": "The credibility of a nation's macroeconomic trajectory depends as much on the robustness of its statistical architecture as on its underlying productive performance. With the Ministry of Statistics and Programme Implementation revising the base year for India's National Accounts from 2011-12 to 2022-23 in 2026, policymakers have acquired a much-needed lens to view an economy that has undergone profound structural shifts over the past decade. An outdated base year inevitably suffers from substitution bias and fails to capture the value addition of emerging digital ecosystems, renewable energy transitions, and formalized supply chains. By integrating high-frequency administrative datasets—such as Goods and Services Tax Network filings, Public Financial Management System expenditure trails, and expanded corporate disclosures—the revised series narrows the long-standing discrepancy between aggregate expenditure and production estimates. However, statistical modernization must not be mistaken for developmental completeness. Even a methodologically pristine Gross Domestic Product figure remains a quantitative measure of market throughput rather than a barometer of human flourishing. It accounts for the monetization of transactions while remaining blind to regional wealth concentration, the depletion of natural aquifers, and the unpaid domestic labor that subsidizes the formal workforce. Consequently, while the 2022-23 base year sharpens the Reserve Bank of India's ability to gauge output gaps and calibrate monetary policy, long-term fiscal planning must supplement headline growth metrics with multidimensional indicators of health, educational attainment, and ecological sustainability.",
    "answer": "Base Year Revision and developmental realities\nThe revision of India's national accounts base year to 2022-23 modernizes the nation's statistical books, impacting the RBI's capacity to guage output gaps and configure the next monetary policy. It minimizes substitution bias and captures formal, digital and green energy transitions. However, GDP remains an objective measure of market throughtput without biases for regional wealth, natural aquifers, unpaid labour etc. Thus, policy should compliment GDP with multdimensiional socio-economic indicators."
  },
  {
    "id": "attempt-1793285837052",
    "userId": "user-1792841787559-knq85",
    "studentName": "AJ",
    "counted": true,
    "clientMeta": {
      "focusLossCount": 0,
      "maxSingleInsertChars": 1,
      "trackedDeltaLength": 2669,
      "dropEvents": 0,
      "pasteAttempts": 0
    },
    "marks": 15,
    "sessionId": "sess-1793284797739-b4xqv",
    "attemptType": "standard",
    "tag": "ESI",
    "wordCount": 454,
    "timeTakenSeconds": 998,
    "question": "Analyze the impact of global supply chain disruptions on India's current account deficit and suggest strategic measures to mitigate these risks.",
    "submittedAt": "2026-10-29T14:57:17.052Z",
    "wpm": 27,
    "answer": "Recent change in the Geopolitical landscape, wars and the Pandemic have had a significant effect on the pre 2019 supply chain of the world. India runs a current account deficit normally due as it's imports usually exceed it's exports. The disruption of supply chains has had the following effects on the current account deficit of India:\n1. The Pandemic resulted in increased freight charges which increased the landing cost of the imports and thus resulted in an increase in CAD.\n2. The Russia - Ukraine war resulted in the disruption of Wheat and other supplements to the world and resulted in increased cost of imports for India.\n3. The recent war between USA-Israel and Iran has resulted in the closure of the Strait of Hormuz, through which almost all of India's Oil and Natural gases used to flow. Due to the closure of the strait, the Crude Oil barrel prices have surpassed price of 120 dollar per barrel. This has raised the cost of importing crude oil and Natural gas for India. Also, India depends on fertiliser imports whose prices had risen before reducing. This has resulted in a situation that this year's fertiliser subsidy could be one of the highest, this inturn increased burden on the government fiscal arithmetic.\nWhat strategic measures can be taken to reduce or mitigate the risks of disruption of global supply chains:\n1. A country needs to diversify it's trade partenrs both for imports and exports, so that the closure of one route does not bring an entire country to a halt.\n2. In the context of the closure of strait of hormuz and the crude oil crisis, Strategic Petroleum Reserves could be helpful. These reserves can be used whenever there is a supply deficit, and can help tide over the country's demand for a few days or weeks, till new routes or sources of imports are found.\n3. India needs to increase it's manufacturing base by attracting foreign capital and knowledge, and try to cultivate domestic talent. The increased manufacturing base helps in improving the exports and thus may contribute to reduced Current account deficit.\n4. Structural reforms in the country in the fields of labour, land and capital can help attract foreign capital, which can improve the Capital account surplus, which inturn can be used to manage current account deficit.\nGiven how uncertain the world we are living in, in the context of geopolitics and the technology and trade war between USA and China, India needs to plan and be Atmanirbhar in order to develop it's capabilities and not get affected by the Supply chain disruptions. It is a long way, but with the right policy design and Implementation, and the Demographic dividend, we can get there."
  },
  {
    "id": "attempt-1793256855526",
    "userId": "user-1792841787559-knq85",
    "studentName": "AJ",
    "passageWordCount": 226,
    "copiedPhrases": [
      "between aggregate expenditure and production estimates"
    ],
    "passageTitle": "Statistical Modernization and the New National Accounts Architecture",
    "precisMinWords": 67,
    "precisTargetWords": 75,
    "precisMaxWords": 83,
    "passageSource": "library",
    "sessionId": "sess-1793256254826-q3t3y",
    "submittedAt": "2026-10-29T06:54:15.526Z",
    "attemptType": "precis",
    "tag": "Precis (Economy)",
    "marks": 30,
    "wordCount": 72,
    "wpm": 8,
    "clientMeta": {
      "trackedDeltaLength": 489,
      "dropEvents": 0,
      "maxSingleInsertChars": 1,
      "pasteAttempts": 0,
      "focusLossCount": 5
    },
    "question": "Write a précis of the following passage in about 75 words (allowed band: 67 to 83 words). Provide an appropriate title.",
    "copiedPercentage": 8,
    "counted": false,
    "timeTakenSeconds": 566,
    "copiedWordsCount": 6,
    "passageText": "The credibility of a nation's macroeconomic trajectory depends as much on the robustness of its statistical architecture as on its underlying productive performance. With the Ministry of Statistics and Programme Implementation revising the base year for India's National Accounts from 2011-12 to 2022-23 in 2026, policymakers have acquired a much-needed lens to view an economy that has undergone profound structural shifts over the past decade. An outdated base year inevitably suffers from substitution bias and fails to capture the value addition of emerging digital ecosystems, renewable energy transitions, and formalized supply chains. By integrating high-frequency administrative datasets—such as Goods and Services Tax Network filings, Public Financial Management System expenditure trails, and expanded corporate disclosures—the revised series narrows the long-standing discrepancy between aggregate expenditure and production estimates. However, statistical modernization must not be mistaken for developmental completeness. Even a methodologically pristine Gross Domestic Product figure remains a quantitative measure of market throughput rather than a barometer of human flourishing. It accounts for the monetization of transactions while remaining blind to regional wealth concentration, the depletion of natural aquifers, and the unpaid domestic labor that subsidizes the formal workforce. Consequently, while the 2022-23 base year sharpens the Reserve Bank of India's ability to gauge output gaps and calibrate monetary policy, long-term fiscal planning must supplement headline growth metrics with multidimensional indicators of health, educational attainment, and ecological sustainability.",
    "answer": "Revision and Scope of GDP\nThe recent base year revision of GDP by the Statistics ministry replaces the outdated measure, as the Indian economy has undergone structural changes. The new series reduces the decrepancy between aggregate expenditure and production estimates of GDP, as it integrates High-frequency indicators in the dataset. However, even this statistical modernization fails to measure qualitative aspects of an economy. This revision helps the RBI in framing Monetary policy."
  },
  {
    "id": "attempt-1793191506641",
    "userId": "user-1792672264774-zksch",
    "studentName": "AYUSHI",
    "marks": 30,
    "timeTakenSeconds": 1501,
    "counted": true,
    "question": "Write a précis of the following passage in about 130 words (allowed band: 117 to 143 words). Provide an appropriate title.",
    "wordCount": 128,
    "sessionId": "sess-1793191152275-ova8v",
    "wpm": 5,
    "tag": "Precis (Governance)",
    "submittedAt": "2026-10-28T12:45:06.641Z",
    "attemptType": "standard",
    "clientMeta": {
      "trackedDeltaLength": 962,
      "pasteAttempts": 0,
      "dropEvents": 0,
      "maxSingleInsertChars": 1,
      "focusLossCount": 0
    },
    "answer": " \"BANKING REQUIRES ORGANIZATIONAL CULTURE TO MITIGATE BANK CRISES\"\n\nThe stability of the financial ecosystem relies on it's corporate govenance mechanism. Unlike Non-financial corportations commercial banks have more public liability as it consist of unsecured deposits of citizen whose oversight can treathens national financial stability. Over years these banking failure shows a consistent pattern of structural vulnerablity in the management oversight and this procedural failure and questionable practices by senoir management are often the reason for such failures. Thus regulatory framworks have mandated uncompromising sepration between senior management and independent oversight. An independent director must posses technical expertise and moral courge to intrerogate complex tasks and a proper transparent risk management function needs to be established in the bank. Thus, an sustainable banking requries proper orgnizational culture and complience. "
  },
  {
    "id": "attempt-1792838919127",
    "userId": "user-1792475331614-7tgz3",
    "studentName": "Nachiket",
    "submittedAt": "2026-10-24T10:48:39.127Z",
    "marks": 10,
    "question": "What is code of conduct? How it is important in an organization?",
    "wordCount": 417,
    "attemptType": "standard",
    "timeTakenSeconds": 1122,
    "counted": true,
    "clientMeta": {
      "focusLossCount": 0,
      "pasteAttempts": 0,
      "trackedDeltaLength": 2668,
      "maxSingleInsertChars": 1,
      "dropEvents": 0
    },
    "sessionId": "sess-1792837751978-x1zp2",
    "wpm": 22,
    "tag": "FM",
    "answer": "The set of guidelines which are meant to be followed by the different levels within same organizations known as code of conduct. These guidelines help the employee in a prescibed manner and to be in line with rules and regulations of the organizations. With all the people comply with these set of principles, overall envirnoment and the working culture of the organizations can run smoothly. Some of the key components of COC are Ethical priciples compliance, prevention of sexual harassment, conflict of intrest etc. COC acts as the navigator for all the employees and helps them behave uniformly. To make people follow these rules and regulations organizations have to take action to teach their employees regarding the principle. following are the different principles ways through which code of conduct can be implemented in an organization.\n1. Set the appropiate and required rules : Higher level managers should understand organizational goals, objectives properly and set of appropiate and required rules which needs to be followed by the lower level employee. for example : to avoid the risk and the scandals in the corporate organizations can take the help of guidelines of corporate governance which are mentioned in the Companies Act.\n2. Communication and training : Communication plays a very crucial role in any field. Effective communication can help to impart knowledge. Also, proper training and development sessions can be conducted so that employees can build their personality awarding to the requirements. for example: In many businesses where employee directly come in contact with the customers; employees are taught to handle the situation calmly.\n3. Monitoring and reporting : Supervision and periodical revision should be given so that to understand whether the policies are being implemented properly or not. And if not required actions should be taken to overcome the problem.\n4. Envirnoment and Accountiblity: Some people will comply and some will resist, so reward and punishment system should be maintained. These can help people to convert their mind from resistance to compliance. for example : appraising the employees and giving them rewards for good work can tempt other people to work accordingly.\n Keeping in view of all the above points, we can conclude that with good strategy and approach , how code of conduct can be implemented in an organization. These set of principles are not only helpful for the organizations but also they can be helpful for individual level as it can help to develop the personality, maintain healthy relations ata workplace, seek ethical standards , and overall foster the growth of the organization."
  },
  {
    "id": "attempt-1792764033897",
    "userId": "user-1792475331614-7tgz3",
    "studentName": "Nachiket",
    "wordCount": 524,
    "tag": "FM",
    "wpm": 19,
    "marks": 15,
    "question": "Explain the functions of the Insurance Regulatory and Development Authority of India(IRDAI) and discuss its recent intitatives to enhance the Insurance sector in India.",
    "timeTakenSeconds": 1652,
    "sessionId": "sess-1792762317443-dgney",
    "attemptType": "standard",
    "counted": true,
    "submittedAt": "2026-10-23T14:00:33.897Z",
    "clientMeta": {
      "dropEvents": 0,
      "pasteAttempts": 0,
      "trackedDeltaLength": 3556,
      "maxSingleInsertChars": 1,
      "focusLossCount": 8
    },
    "answer": "The Insurance and Regulatory Authority of India (IRDAI) was incorporated in the year 1999 on the recommendations of Melhotra committee Report. The aim of IRDAI is to foster development and regulations in the insurance industry. The IRDAI was empowered to frame regulatory policies for the insurance sector under section 114A of the Insurance Act of 1938. There are various roles of IRDAI, some of them are as follows:\nfunctions of IRDAI:\n1. SECURITY INTEREST Of Policy holders: the IRDAI ensures that the interest of policyholders is meant to be secured, it supervises various aspects such as surrender value, settlement of claims, nominations and other policy terms to build confidence among investors.\n2. Registration to insurance companies: The IRDAI congrant; cancel ; and renew the certificate of registration of insurance companies ; thus ensuring that only complaint and capable insurance companies exists in the sector.\n3. Code of conduct for assessors and surveyors : Another function of the regulatory authority is to implement a code of conduct and frame policies for assessors and surveyors to maintain the intergirty of the assessment industry. for instance code of conduct application in case of property damage.\n4. Standardization for intermediaries: The IRDAI frames the policies educational limits and training requirements for intermediaries. This helps in providing the policy holders with a greater experience.\n5. Regulation and control : the regulatory authority granted to regulate the insurance sector under the insurance act of 1938. The aim behind is to comply with the regulatory norms and reluctance of discrepancies and mal-fuction in the sector.\nHere are some recent initiaives taken by IRDAI which made the insurance industry more favorable for the stakeholders. Some of which are being explained below:\n1. Lifted age limit for buying insurance : Recently IRDAI has removed restricitions on the age bar (i.e 65 years) to invest in the insurance sector which encourages more investors to invest in the insurance policies.\n2. Bima Sugam: The new component Bima Sugam portal provides one stop platform to all stakeholdes i.e policyholders ; intermediaries ; insurance repositories and the other insurance companies. It will provide further impetus to vision insurance for all by 2047.\n3. Regulatory simplification: The IRDAI has streamlined its regulatory framework by consolidating 34 existing regulations into 6. This reduction in complexity will help consumers to understand the rules of their insurance policies.\n4. Mandatory e-insurance : The IRDAI has mandated all the insurers to convert their insurance policies in digital format. This inititive will help in negotiating document errors and will bring transparency.\n5. reduction un health insurance waiting period : The waiting period for health insurance has been reduced to 36 months from the previous 48 months ; policyholders can avail their claims in a shorter period.\n The IRDAI serves as a backbone of the insurance sector it oversees India's insurance sector, ensuring compliance, protecting policyholders and fosters insurance industry growth. IRDAI plays a crucial role in maintaning stability and promoting financial inclusion.\nRecent initiatives such as promoting digitilization ; enhace consumer protection and streamlining regulation . looking forwarde it must continue to adopt new regulation; fostering innovation and addressing emerging challenges to further strengthen the landscape of insurance sector and contribute to India's socio-economic progress."
  },
  {
    "id": "attempt-1792761888619",
    "userId": "user-1792475331614-7tgz3",
    "studentName": "Nachiket",
    "question": "What are the environmental, social, and economic impacts of climate change in India. What are the inititives taken by regulators and other financial institutions to tackle these efforts",
    "attemptType": "standard",
    "submittedAt": "2026-10-23T13:24:48.619Z",
    "sessionId": "sess-1792761884129-2r4v0",
    "wpm": 17,
    "counted": true,
    "tag": "Essay",
    "clientMeta": {
      "trackedDeltaLength": 1665,
      "dropEvents": 0,
      "focusLossCount": 0,
      "maxSingleInsertChars": 0,
      "pasteAttempts": 0
    },
    "marks": 15,
    "wordCount": 234,
    "timeTakenSeconds": 841,
    "answer": "Climate change refers to long-term shifts in temperature and weather patterns. It has significant environmental; social; and economic impacts on India due to its vast populations ; diverse ecosystem ; and heavy realiance on agriculture.\n1. Envirnomental Impacts: i) Rising temperature: India is experiencing more frequent and intense heatwaves with cities like Delhi and Jaipur recording temperature above 50 degree celcius.\nii) Glacier melting: The Himalayan glaciers are melting rapidly ; threatneing water security for millions who depend on rivers like Ganga and Bramhaputra.\niii) Sea level rise: Costal areas (Cities) like Mumbai ; Chennai; and Kolkata face flooding and land loss due to rising sea levels.\niv) Biodiversitiy loss: Climate change threatens species in India's forest ; wetlands and marine ecosytem; including tigers ; elephants and coral reefs.\n2. Social Impact: i) water scarcity: Changing monsoons patterns and declinging groundwater levels are leading to severe water shortages in states like Maharashtra and Rajasthan.\nii) Health crises: Increased heat stress ; vector-brone diseses like Dengue and malaria and air pollution related illness are on the rise.\niii) food insecurity: Unpredictable rainfalls and rising tempreatures are reducing crop yields leading to malnutrition and higher food prices.\niv)Migration and displacement: Climate disasters are forcing rural populations to migrate to overcrowded urban areas; increasing unemployment and slum growth.\n3. Economic Impacts : i)Agriculture Loss: With over 50% of India's workforce is employed in agriculture ; erratic moonsons and heat stress are reducing productivity and incomes.\nii)"
  },
  {
    "id": "attempt-1792678080592",
    "userId": "user-1792476201430-uu0ih",
    "studentName": "Nachiketa",
    "tag": "Essay",
    "wordCount": 260,
    "timeTakenSeconds": 1136,
    "submittedAt": "2026-10-22T14:08:00.592Z",
    "wpm": 14,
    "marks": 10,
    "question": "Responsible AI: Balancing Innovation, Ethics, and Regulation",
    "answer": "Artificial intelligence is transforming societies, economies and governments around the world. Its application ranges from healthcare and financial services to learning and academia. However, with its increasing application in our daily lives it becomes imperative that it remains transparent and accountable. This is where Responsible AI gains prominence. It basically means designing and developing AI models in an ethical and fair manner.\n\nGovernments around the world are thinking about how to balance innovation and regulation in AI. Too much regulation can stiffle innovation and too less regulation can create issues such as deepfakes, privacy violation and rouge models. There is no global consensus or guidelines yet on AI but on one aspect all governments agree that AI should be regulated based on the four core pillars of accountability( person or institution developing the model is responsible), fairness( there should be no bias and discrimination), transparency( models can be evaluated by external agencies and developers) and understandability( how the model is generating output). In India, financial regulators such as RBI has formed fREE-AI committee to study its application and have formulated seven core pillars or sutras. SEBI has come with its own guidelines regarding the use of AI in capital markets, algo trading and investment advisory.\nTo conclude, incorporating the ethical principles right from model building, training and development will be a right step. It will ensure that we are using AI for the greater good and benefit of the society. The need of the hour is to attain a global concensus on regulating ensuring we balance both innovation and regulation."
  },
  {
    "id": "attempt-1792595988118",
    "userId": "user-1792476201430-uu0ih",
    "studentName": "Nachiketa",
    "question": "ndia's Demographic Dividend: Opportunity or Challenge?",
    "marks": 10,
    "timeTakenSeconds": 1052,
    "tag": "Essay",
    "wordCount": 277,
    "submittedAt": "2026-10-21T15:19:48.118Z",
    "wpm": 16,
    "answer": "Demographic dividend is a phenomenon where woking age population grows more than dependent population( elderly and children) and drives economic growth. According to UNfPA, India's median age is 29.5 years, this is low as compared to other developed countries. This presents an opportunity to gain economic growth and prosperity and make our country developed. However, there are challenges also which needs to be addressed.\nA young population brings higher savings, greater labor supply, and stronger domestic consumption. With proper skill development and industrial expansion, India can become a global manufacturing and services hub. Initiatives such as Skill India Mission, National Education Policy 2020, PMKVY, and Production Linked Incentive schemes aim to channelize youth energy into productive employment and entrepreneurship.\nHowever, the demographic dividend is not automatic and can turn into a demographic disaster if adequate jobs, quality education, and healthcare are not provided. According to industry reports, employability among graduates remains a major concern due to skill mismatch and rapid technological changes like automation and artificial intelligence. Moreover, low female labor force participation, informalization of the workforce, and regional disparities between southern and northern states pose structural bottlenecks.\nTo conclude, India's demographic window is a time-bound opportunity that will begin to close as the population ages in the coming decades. Therefore, focused investments in human capital, vocational training, healthcare infrastructure, and labor-intensive manufacturing are essential to transform this youth bulge into sustainable and inclusive economic development."
  }
];

export const IMPORTED_ANNOUNCEMENTS = [
  {
    "id": "ann-1",
    "title": "RBI Grade B Phase II Descriptive Simulator Active",
    "content": "We have updated the practice interface to match the actual CBT layout used in the official RBI Grade B Phase II examinations. Focus on direct writing, watch the live word limits (400 words for 10 Marks, 600 words for 15 Marks), and export clean PDF reports of your practice.",
    "date": "2026-06-28",
    "isImportant": true
  },
  {
    "id": "ann-2",
    "title": "Autosave Protection Enabled",
    "content": "Our autosave engine operates every 5 seconds. If you accidentally close your browser, switch tabs, or lose internet connection, your written script remains perfectly safe. Simply log back in to recover your draft instantly.",
    "date": "2026-06-29",
    "isImportant": false
  }
];

export const IMPORTED_ROADMAP = [
  {
    "id": "road-1",
    "title": "Optional AI Evaluation & Diagnostics",
    "description": "Enabling on-demand grammatical, structural, and conceptual feedback using state-of-the-art LLM prompts without changing the focus-mode nature of the practice window.",
    "status": "planned",
    "quarter": "Q3 2026",
    "category": "Analysis"
  },
  {
    "id": "road-2",
    "title": "Official Descriptive Answers Repository",
    "description": "Providing structural outlines, model key phrases, and official RBI annual report reference points for standard syllabus topics.",
    "status": "in-progress",
    "quarter": "Q3 2026",
    "category": "Resources"
  }
];

export const IMPORTED_UPDATES = [
  {
    "id": "upd-1",
    "version": "v1.4.0",
    "date": "2026-06-28",
    "title": "Official Examination CBT Skin Release",
    "description": "Polished the exam interface to strictly mirror government computer-based testing layouts.",
    "type": "feature"
  }
];

export const IMPORTED_UNLOCK_CODES = [
  {
    "id": "code-1",
    "code": "UNLOCK2026",
    "bonusCredits": 5,
    "description": "Admin Special Access Code (5 Evaluations)",
    "createdAt": "2026-06-30T00:00:00Z"
  },
  {
    "id": "code-2",
    "code": "RBI2026",
    "bonusCredits": 10,
    "description": "RBI Grade B Candidate Pass (10 Evaluations)",
    "createdAt": "2026-06-30T00:00:00Z"
  },
  {
    "id": "code-3",
    "code": "SOHEB2026",
    "bonusCredits": 20,
    "description": "Admin Master Pass (20 Evaluations)",
    "createdAt": "2026-06-30T00:00:00Z"
  }
];

import { hashPassword } from '../src/server/auth';
import { DEFAULT_APPEAL_QUESTIONS } from '../src/server/activityGuard';
import { INITIAL_PRESET_PASSAGES } from '../src/config/precisConfig';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, doc, setDoc } from 'firebase/firestore';

async function runImport() {
  console.log('Starting full data import into /data/db.json and Firestore...');

  const auth_secrets: Record<string, any> = {};
  const sanitizedUsers: any[] = [];
  const userActivity: Record<string, any> = {};
  const loginActivity: Record<string, any> = {};

  for (const rawUser of IMPORTED_USERS) {
    const u: any = { ...rawUser };
    const pw = u.passwordHash || '2026rbi';
    const hashed = await hashPassword(pw);
    auth_secrets[u.id] = {
      userId: u.id,
      hash: hashed,
      updatedAt: new Date().toISOString(),
      mustChangePassword: false,
      tokenVersion: 1
    };
    delete u.passwordHash;
    sanitizedUsers.push(u);

    // Derive last genuine answer date from attempts if available
    const userAttempts = IMPORTED_ATTEMPTS.filter(a => a.userId === u.id);
    const latestAttempt = userAttempts[0];
    const lastDateStr = latestAttempt
      ? latestAttempt.submittedAt.slice(0, 10)
      : (u.approvedAt || u.createdAt || '2026-10-30T00:00:00Z').slice(0, 10);

    userActivity[u.id] = {
      userId: u.id,
      lastGenuineAnswerDate: lastDateStr,
      missedDays: 0,
      activityStatus: 'ok',
      blockedAt: null,
      blockCount: 0,
      unblockedAt: null,
      integrityWarnings: 0,
      integrityWarningUnacknowledged: false,
      adminNote: ''
    };

    if (latestAttempt || u.lastEvaluationAt) {
      const lastLoginTime = latestAttempt?.submittedAt || u.lastEvaluationAt || u.approvedAt || u.createdAt;
      loginActivity[u.id] = {
        userId: u.id,
        lastLoginAt: lastLoginTime,
        previousLoginAt: u.approvedAt || u.createdAt || null,
        loginCount: Math.max(1, u.totalAttempts || 1),
        recentLogins: [lastLoginTime],
        lastDevice: 'Desktop · Chrome'
      };
    }
  }

  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbFile = path.join(dataDir, 'db.json');
  let existingDb: any = {};
  if (fs.existsSync(dbFile)) {
    try {
      existingDb = JSON.parse(fs.readFileSync(dbFile, 'utf-8'));
    } catch {}
  }

  const questionsToSave = existingDb.questions || [];
  const coursesToSave = existingDb.test_courses || [];
  const chaptersToSave = existingDb.test_chapters || [];
  const itemsToSave = existingDb.test_items || [];
  const testQuestionsToSave = existingDb.test_questions || [];

  const dbPayload = {
    users: sanitizedUsers,
    auth_secrets,
    attempts: IMPORTED_ATTEMPTS,
    announcements: IMPORTED_ANNOUNCEMENTS,
    roadmap: IMPORTED_ROADMAP,
    updates: IMPORTED_UPDATES,
    questions: questionsToSave,
    unlockCodes: IMPORTED_UNLOCK_CODES,
    drafts: {},
    precisDrafts: {},
    precisPassages: INITIAL_PRESET_PASSAGES,
    userActivity,
    integrityFlags: [],
    unblockAppeals: [],
    activityEvents: [],
    appealQuestions: DEFAULT_APPEAL_QUESTIONS,
    loginActivity,
    test_courses: coursesToSave,
    test_chapters: chaptersToSave,
    test_items: itemsToSave,
    test_questions: testQuestionsToSave,
    mcq_attempts: existingDb.mcq_attempts || []
  };

  fs.writeFileSync(dbFile, JSON.stringify(dbPayload, null, 2), 'utf-8');
  console.log(`✅ Wrote ${sanitizedUsers.length} users, ${IMPORTED_ATTEMPTS.length} attempts, ${questionsToSave.length} questions, ${testQuestionsToSave.length} test series questions to ${dbFile}`);

  // Also sync to Firestore so real-time client listeners receive the imported dataset
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      const app = getApps().length === 0 ? initializeApp(cfg) : getApp();
      const db = initializeFirestore(app, {
        ignoreUndefinedProperties: true,
        experimentalForceLongPolling: true
      }, cfg.firestoreDatabaseId || '(default)');

      const clean = (obj: any) => JSON.parse(JSON.stringify(obj));

      console.log('Syncing collections to Firestore...');
      await Promise.all([
        ...sanitizedUsers.map(u => setDoc(doc(db, 'users', u.id), clean(u))),
        ...IMPORTED_ATTEMPTS.map(a => setDoc(doc(db, 'attempts', a.id), clean(a))),
        ...IMPORTED_ANNOUNCEMENTS.map(a => setDoc(doc(db, 'announcements', a.id), clean(a))),
        ...IMPORTED_ROADMAP.map(r => setDoc(doc(db, 'roadmap', r.id), clean(r))),
        ...IMPORTED_UPDATES.map(u => setDoc(doc(db, 'updates', u.id), clean(u))),
        ...questionsToSave.map((q: any) => {
          const copy = { ...q };
          delete copy.modelAnswer;
          return setDoc(doc(db, 'questions', q.id), clean(copy));
        }),
        ...INITIAL_PRESET_PASSAGES.map(p => setDoc(doc(db, 'precis_passages', p.id), clean(p))),
        ...coursesToSave.map((c: any) => setDoc(doc(db, 'test_courses', c.id), clean(c))),
        ...chaptersToSave.map((ch: any) => setDoc(doc(db, 'test_chapters', ch.id), clean(ch))),
        ...itemsToSave.map((t: any) => setDoc(doc(db, 'test_items', t.id), clean(t)))
      ]);

      // Batch test_questions in chunks of 20
      for (let i = 0; i < testQuestionsToSave.length; i += 20) {
        const chunk = testQuestionsToSave.slice(i, i + 20);
        await Promise.all(chunk.map((tq: any) => setDoc(doc(db, 'test_questions', tq.id), clean(tq))));
      }
      console.log('✅ Synced all collections to Firestore successfully!');
    }
  } catch (err: any) {
    console.warn('Firestore sync warning:', err?.message || err);
  }

  process.exit(0);
}

runImport();


