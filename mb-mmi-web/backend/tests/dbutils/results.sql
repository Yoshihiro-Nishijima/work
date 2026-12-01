BEGIN TRANSACTION;
CREATE TABLE Results (
  name TEXT PRIMARY KEY NOT NULL,
  toolData TEXT NOT NULL,
  status INTEGER NOT NULL,
  processTime INTEGER DEFAULT NULL,
  executionDate INTEGER NOT NULL,
  reExecuted INTEGER NOT NULL,
  class TEXT NOT NULL,
  idw TEXT NOT NULL,
  idp TEXT NOT NULL,
  recipe TEXT NOT NULL,
  port TEXT NOT NULL,
  slotNo INTEGER NOT NULL,
  lotID TEXT NOT NULL,
  processID TEXT NOT NULL,
  jobType TEXT NOT NULL,
  operator TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  imageNum INTEGER NOT NULL,
  hasDesign INTEGER NOT NULL,
  error TEXT DEFAULT NULL,
  diskSize INTEGER NOT NULL,
  isLocked INTEGER NOT NULL
);
INSERT INTO Results VALUES('20230202_090508_20221222_093332_MB_MMI_4nm','20221222_093332_MB_MMI_4nm',0,187,1675296308,0,'MB','STD_Ver2_W000','inspection_MMI_4nm','MMI_4nm','A',10,'','','Matching','','',9919,1,NULL,0,0);
INSERT INTO Results VALUES('20230306_085238_20230228_100000_MB_2nm_demo','20230228_100000_MB_2nm_demo',0,326,1678060358,0,'MB','STD_Ver2_W000','inspection_MMI_2nm_demo','2nm_demo','A',19,'','','Trainable D2DB','','',546,0,NULL,0,0);
INSERT INTO Results VALUES('20230222_085202_20230220_184552_MB_inspection_MMI_4nm_demo','20230220_184552_MB_inspection_MMI_4nm_demo',0,71,1677023522,0,'MB','STD_Ver2_W000','inspection_MMI_4nm_demo','inspection_MMI_4nm_demo','A',19,'','','Matching','','',4823,0,NULL,0,0);
INSERT INTO Results VALUES('20230213_115044_20221222_093332_MB_MMI_4nm','20221222_093332_MB_MMI_4nm',0,385,1676256644,0,'MB','STD_Ver2_W000','inspection_MMI_4nm','MMI_4nm','A',10,'','','Matching','','',9919,0,NULL,0,0);
INSERT INTO Results VALUES('20230222_155652_20230220_184552_MB_inspection_MMI_4nm_demo','20230220_184552_MB_inspection_MMI_4nm_demo',0,91,1677049012,0,'MB','STD_Ver2_W000','inspection_MMI_4nm_demo','inspection_MMI_4nm_demo','A',19,'','','Matching','','',4823,0,NULL,0,0);
INSERT INTO Results VALUES('20240101_000000_20240101_000000_test_MB_MMI_2nm_Area4_2_1mfov','20240101_000000_test_MB_MMI_2nm_Area4_2_1mfov',0,315,1704034800,2,'MB','STD_Ver2_W000','inspection_MMI_2nm_Area4','MMI_2nm_Area4_2_1mfov','A',20,'','','Trainable D2DB','','',91,0,NULL,0,0);
INSERT INTO Results VALUES('20240101_235959_20240101_232359_test_MB_MMI_2nm_Area4_2_1mfov','20240101_235959_test_MB_MMI_2nm_Area4_2_1mfov',0,315,1704121199,1,'MB','STD_Ver2_W000','inspection_MMI_2nm_Area4','MMI_2nm_Area4_2_1mfov','A',20,'','','Trainable D2DB','','',91,0,NULL,0,0);
INSERT INTO Results VALUES('20240102_000000_20240102_000000_test_MB_MMI_2nm_Area4_2_1mfov','20240102_000000_test_MB_MMI_2nm_Area4_2_1mfov',0,315,1704121200,1,'MB','STD_Ver2_W000','inspection_MMI_2nm_Area4','MMI_2nm_Area4_2_1mfov','A',20,'','','Trainable D2DB','','',91,0,NULL,0,0);
INSERT INTO Results VALUES('20240102_235959_20240102_235959_test_MB_MMI_2nm_Area4_2_1mfov','20240102_235959_test_MB_MMI_2nm_Area4_2_1mfov',0,315,1704207599,1,'MB','STD_Ver2_W000','inspection_MMI_2nm_Area4','MMI_2nm_Area4_2_1mfov','A',20,'','','Trainable D2DB','','',91,0,NULL,0,0);
COMMIT;
