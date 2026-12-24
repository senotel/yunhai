// The question that keeps a chapter open. Every chapter of the story ends on something unsettled; the next chapter opens with it as a
// question, each stop on the way leaves it standing, and the story stop answers it. The question is always one the story really answers.
const Q = {
  t1u1: 'Xiaoyu has three days at home. What has changed while she was away?',
  t1u2: 'Someone is shouting at the door. Who is it?',
  t1u3: 'What does Grandma want to tell her tonight?',
  t1u4: 'Grandma is closing the teahouse. Is that what she really wants?',
  t1u5: 'The train leaves in the morning. Can Xiaoyu walk away?',
  t1u6: 'Someone called her name. Will she still catch the train?',
  t2u1: 'She stayed. So where is she going to live?',
  t2u2: 'Chen Hao looked at the ceiling and said nothing. What did he see?',
  t2u3: 'The roof leaks. How bad is it?',
  t2u4: 'He gave the shelf one hard push. What happened?',
  t2u5: 'Opening day is close. What is hiding in the old cupboard?',
  t2u6: 'Small, cold, and at the very back. What did she touch?'
};
export const hook = id => Q[id] || '';
// what a finished stop leaves open: the chapter's question until its story has been read, then the next chapter's
export const open = (id, node, nextId, storyDone) => node === 'chapter' ? hook(nextId) : storyDone ? '' : hook(id);
