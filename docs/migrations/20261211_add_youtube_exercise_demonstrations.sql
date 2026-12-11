alter table public.exercises
  add column if not exists demonstration_video_url text;

-- The original catalogue's ID 7 conflict maps Aerobic Exercise Training to ID 21.
update public.exercises as e
set demonstration_video_url = videos.video_url
from (values
  (1,  'https://www.youtube.com/watch?v=Ow8AQubtCCI'),
  (2,  'https://www.youtube.com/watch?v=vHMJ0zgrsFU'),
  (3,  'https://www.youtube.com/watch?v=GEIjSdvDRc4'),
  (4,  'https://www.youtube.com/watch?v=MW2WG5l-fYE'),
  (5,  'https://www.youtube.com/watch?v=OOlDL5eUikM'),
  (6,  'https://www.youtube.com/watch?v=Ubh9yjgBR8s'),
  (21, 'https://www.youtube.com/watch?v=qhenv9eOxT0'),
  (8,  'https://www.youtube.com/watch?v=qFr_-1yBsGk'),
  (9,  'https://www.youtube.com/watch?v=g__BYaS9viw'),
  (10, 'https://www.youtube.com/watch?v=UkXW1tKJyqc'),
  (11, 'https://www.youtube.com/watch?v=b9B-TxzmKfQ'),
  (12, 'https://www.youtube.com/watch?v=wPf0MAG92xE'),
  (13, 'https://www.youtube.com/watch?v=Tqdd9DB9wcg'),
  (14, 'https://www.youtube.com/watch?v=Joein0uh-yE'),
  (15, 'https://www.youtube.com/watch?v=Naqybc5n9N4'),
  (16, 'https://www.youtube.com/watch?v=sPXXerFPZdg'),
  (17, 'https://www.youtube.com/watch?v=RvbHBo2lABA'),
  (18, 'https://www.youtube.com/watch?v=fEG5_3VWFOU'),
  (19, 'https://www.youtube.com/watch?v=a0ca5WhpLnM'),
  (20, 'https://www.youtube.com/watch?v=Hq2R4iNQmhs')
) as videos(exercise_id, video_url)
where e.id = videos.exercise_id
  and nullif(btrim(e.demonstration_video_url), '') is null;

notify pgrst, 'reload schema';
