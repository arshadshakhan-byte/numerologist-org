export const readings = [
  [1, 'one', 'the initiator', 'One is a symbol of beginnings. You don’t have to see the whole path to take the first step. What is one small thing you would love to begin?'],
  [2, 'two', 'the peacemaker', 'Two is a symbol of connection. You can listen kindly without losing your own voice. Where could you offer someone that same kindness, and give a little of it back to yourself?'],
  [3, 'three', 'the communicator', 'Three is a symbol of creative expression. Think of something you enjoy enough to do just for yourself. What might you make if nobody else ever had to see it?'],
  [4, 'four', 'the builder', 'Four is a symbol of steady care. A small ritual can give your day a sense of home. What simple routine would make tomorrow feel a little more grounded?'],
  [5, 'five', 'the explorer', 'Five is a symbol of curiosity. Sometimes a different route on an ordinary day is enough to see something new. Where would a small change give you room to breathe?'],
  [6, 'six', 'the caregiver', 'Six is a symbol of care. The warmth you offer others is something you can offer yourself, too. What kindness could you give yourself today without having to earn it?'],
  [7, 'seven', 'the seeker', 'Seven is a symbol of quiet inquiry. You don’t have to hurry toward an answer. What question would you like to sit with for a while, simply because it interests you?'],
  [8, 'eight', 'the achiever', 'Eight is a symbol of taking responsibility. You can care about what you accomplish and still make time to rest. Where would a little breathing room help you do what matters?'],
  [9, 'nine', 'the humanist', 'Nine is a symbol of generosity and letting go. Some things can be treasured without being carried forever. What are you ready to set down, with gratitude for what it taught you?'],
  [11, 'eleven', 'the illuminator', 'Eleven is a master number often associated with intuition. Think of a quiet hunch that invited you to look more closely. What did you notice when you gave yourself time to pay attention?'],
  [22, 'twenty-two', 'the master builder', 'Twenty-two is a master number associated with giving an idea a practical shape. A big wish can start with a small act. What is the gentlest first step you could take toward it?'],
  [33, 'thirty-three', 'the master teacher', 'Thirty-three is a master number associated with teaching and service. Sharing what you know can be a gift, and so can knowing when to rest. Where could you help without taking on more than is yours?'],
];

export function lifePathReflectionParts(number) {
  const reading = readings.find(([path]) => path === number);
  if (!reading) return null;
  const [, spokenNumber, title, reflection] = reading;
  return [
    `Take a gentle breath. Your Life Path number is ${spokenNumber}, ${title}.`,
    reflection,
    'Take what feels useful, and leave the rest.',
  ];
}

export function lifePathReflection(number) {
  return lifePathReflectionParts(number)?.join(' ') ?? null;
}
