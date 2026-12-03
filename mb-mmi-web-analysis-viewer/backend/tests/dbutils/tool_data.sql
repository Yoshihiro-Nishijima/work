BEGIN TRANSACTION;
CREATE TABLE ToolData (
  name TEXT PRIMARY KEY NOT NULL,
  executionDate INTEGER NOT NULL,
  class TEXT NOT NULL,
  idw TEXT NOT NULL,
  idp TEXT NOT NULL,
  recipe TEXT NOT NULL,
  port TEXT NOT NULL,
  slotNo INTEGER NOT NULL,
  lotID TEXT NOT NULL,
  processID TEXT NOT NULL,
  operator TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  imageNum INTEGER NOT NULL,
  diskSize INTEGER NOT NULL,
  isLocked INTEGER NOT NULL
);
INSERT INTO ToolData VALUES('20221215_103429_MB_MMI_2nm_45deg',1671068069,'MB','STD_Ver2_W000','inspection_MMI_2nm_45deg','MMI_2nm_45deg','A',10,'','','','',1365,0,0);
INSERT INTO ToolData VALUES('20230224_154748_MB_inspection_MMI_4nm_demo',1677221268,'MB','STD_Ver2_W000','inspection_MMI_4nm_demo','inspection_MMI_4nm_demo','A',19,'','','','',273,0,0);
INSERT INTO ToolData VALUES('20221102_123942_MB_inspection_MMI_unique',1667360382,'MB','STD_Ver2_W000','inspection_MMI_unique','inspection_MMI_unique','A',10,'','','','',364,0,0);
INSERT INTO ToolData VALUES('20221227_120611_MB_MMI_2nm',1672110371,'MB','STD_Ver2_W000','inspection_MMI_2nm','MMI_2nm','A',10,'','','','',9919,0,0);
INSERT INTO ToolData VALUES('20230228_100000_MB_2nm_demo',1677546000,'MB','STD_Ver2_W000','inspection_MMI_2nm_demo','2nm_demo','A',19,'','','','',546,0,0);
INSERT INTO ToolData VALUES('20221222_093332_MB_MMI_4nm',1677546000,'MB','STD_Ver2_W000','inspection_MMI_4nm','2nm_demo','A',19,'','','','',546,0,0);
INSERT INTO ToolData VALUES('20230220_184552_MB_inspection_MMI_4nm_demo',1676896552,'MB','STD_Ver2_W000','inspection_MMI_4nm_demo','inspection_MMI_4nm_demo','A',19,'','','','',4823,0,0);
COMMIT;
