// Fixed mock papers. Rows 0 to 24 are the starter paper, rows 25 to 36 the puzzle paper.
// Same row format as the other banks. Keep the order: papers pick questions by position.
const row = 'P, Q, R, S, T and U sit in a row facing north.\n• Q is second from the left.\n• T is third to the right of Q.\n• U is immediately right of T.\n• R is at an end.\n• P and S are neighbours, with P to the left of S.\n';
const table = 'Eight people, A to H, sit in a circle facing the centre.\n• A is opposite D.\n• C is second to the left of A.\n• H sits next to both C and D.\n• B is immediately right of A.\n• G is not next to B.\n• E is not next to D.\n• F sits next to B.\n';
const floors = 'J, K, L, M, N and O live on six floors. Floor 1 is the lowest.\n• K lives on an even floor.\n• L lives immediately above K.\n• O lives below K.\n• N lives above L, but not on the top floor.\n• J lives immediately above M.\n';
const tableWhy = 'Clockwise, the only order is A, E, C, H, D, G, F, B. When facing the centre, left is clockwise.';
const floorsWhy = 'N is above L but not on floor 6, so K = 2, L = 3 and O = 1. J and M must be neighbours, so they take 6 and 5, and N gets 4.';

export default [
  ['b', 'Number series', 'What comes next?\n3, 8, 15, 24, 35, ?', '48', '46', '49', '50', 'The gaps are 5, 7, 9, 11, so the next gap is 13. Each term is also n² − 1.'],
  ['b', 'Number series', 'What comes next?\n5, 11, 23, 47, 95, ?', '191', '190', '143', '189', 'Double and add 1: 95 × 2 + 1 = 191.'],
  ['b', 'Number series', 'What comes next?\n4, 9, 19, 34, 54, ?', '79', '74', '84', '78', 'The gaps are 5, 10, 15, 20, so the next gap is 25.'],
  ['i', 'Letter series', 'What comes next?\nB, E, J, Q, ?', 'Z', 'X', 'Y', 'W', 'As positions: 2, 5, 10, 17. The gaps are 3, 5, 7, so add 9 to reach 26, which is Z.'],
  ['b', 'Letter coding', 'If MANGO is written as OCPIQ, how is TABLE written?', 'VCDNG', 'UBCMF', 'VCDMG', 'RYZJC', 'Every letter moves 2 places forward.'],
  ['i', 'Letter coding', 'If COLD is written as XLOW, how is WARM written?', 'DZIN', 'DZJN', 'XBSN', 'EZIM', 'Each letter is swapped for its opposite. The two positions add to 27: W is 23, so it becomes 4, which is D.'],
  ['b', 'Blood relations', 'Arun points to a photo and says, "She is the daughter of my paternal grandfather\'s only son." Who is she to Arun?', 'Sister', 'Mother', 'Cousin', 'Aunt', "The grandfather's only son is Arun's father. His daughter is Arun's sister."],
  ['b', 'Blood relations', 'P is the wife of Q. Q is the father of R. R is the brother of S. What is P to S?', 'Mother', 'Aunt', 'Sister', 'Grandmother', 'R and S are both children of Q. P is his wife, so she is their mother.'],
  ['i', 'Direction sense', 'Meera walks 10 m north, turns right and walks 4 m, then turns right and walks 7 m. Where is she from the start?', '5 m, to the north-east', '5 m, to the south-east', '7 m, to the north-east', '21 m, to the east', 'She ends 10 − 7 = 3 m north and 4 m east. The 3-4-5 triangle gives 5 m.'],
  ['i', 'Row puzzle', `${row}Who sits between Q and S?`, 'P', 'R', 'T', 'U', 'Q = 2, T = 5, U = 6, so R must take the other end, 1. P and S fill 3 and 4 in that order: R, Q, P, S, T, U.'],
  ['i', 'Row puzzle', `${row}Who sits at the right end?`, 'U', 'R', 'T', 'S', 'T is third to the right of Q, so T = 5. U is immediately right of T, at 6.'],
  ['i', 'Round table', 'A, B, C, D, E and F sit in a circle facing the centre.\n• A is opposite D.\n• B is immediately left of A.\n• E is immediately left of D.\n• C is not next to A.\nWho sits immediately right of A?', 'F', 'B', 'C', 'E', 'Clockwise, the order is A, B, C, D, E, F. When facing the centre, right is anticlockwise, so F is on the right of A.'],
  ['b', 'Syllogism', 'All pens are books. Some books are red. Which must be true?\nI. Some pens are red.\nII. Some books are pens.', 'Only II', 'Only I', 'Both I and II', 'Neither I nor II', 'The red books may not be pens, so I is not certain. Pens are books, so some books are pens.'],
  ['b', 'Ranking', 'Ravi is 14th from the top and 27th from the bottom of his class. How many students are in the class?', '40', '41', '42', '39', 'Both ranks count Ravi, so subtract 1: 14 + 27 − 1 = 40.'],
  ['b', 'Percentages', 'The price of rice rises by 25%. By how much must a family cut its use to spend the same?', '20%', '25%', '15%', '30%', 'Use r ÷ (100 + r) = 25 ÷ 125 = 20%.'],
  ['i', 'Profit and loss', 'A shopkeeper marks goods 40% above cost, then gives a 15% discount. What is the profit?', '19%', '25%', '21%', '34%', '1.40 × 0.85 = 1.19, which is 19% above cost.'],
  ['i', 'Time and work', 'A finishes a job in 12 days and B in 18 days. They work together for 4 days, then A leaves. How many more days does B need?', '8', '6', '10', '7', 'Call the job 36 units. A does 3 a day and B does 2. In 4 days they do 20. The other 16 take B 8 days.'],
  ['a', 'Pipes', 'Two pipes fill a tank in 6 hours and 8 hours. A third empties it in 12 hours. How long does it take to fill with all three open?', '4 h 48 min', '4 h 30 min', '5 h 12 min', '3 h 26 min', 'Call the tank 24 units: +4, +3 and −2 gives 5 units an hour. 24 ÷ 5 = 4.8 hours.'],
  ['b', 'Trains', 'A 150 m train crosses a 250 m platform in 20 seconds. What is its speed?', '72 km/h', '45 km/h', '54 km/h', '90 km/h', 'It covers 400 m in 20 s, which is 20 m/s. Multiply by 18/5 to get 72 km/h.'],
  ['b', 'Average speed', 'You go somewhere at 40 km/h and return by the same road at 60 km/h. What is your average speed?', '48 km/h', '50 km/h', '52 km/h', '45 km/h', 'For equal distances use 2xy ÷ (x + y) = 4800 ÷ 100 = 48.'],
  ['i', 'Ages', 'The ages of A and B are in the ratio 5 : 3. In 6 years the ratio will be 7 : 5. How old is A now?', '15', '20', '10', '25', '(5x + 6) ÷ (3x + 6) = 7 ÷ 5 gives x = 3. A is 15 and B is 9.'],
  ['i', 'Probability', 'Two dice are rolled. What is the probability that the sum is 8?', '5/36', '1/6', '1/9', '7/36', 'The pairs are (2,6), (3,5), (4,4), (5,3) and (6,2): 5 out of 36.'],
  ['i', 'Permutations', 'How many different arrangements can be made from the letters of LEVEL?', '30', '120', '60', '20', '5 letters with L twice and E twice: 120 ÷ (2 × 2) = 30.'],
  ['b', 'Averages', 'The average of 10 numbers is 24. One number, 36, is replaced by 56. What is the new average?', '26', '25', '28', '44', 'The total goes up by 20. Shared over 10 numbers, the average goes up by 2.'],
  ['i', 'Clock angles', 'What is the angle between the hands of a clock at 4:20?', '10°', '0°', '20°', '5°', '|30 × 4 − 5.5 × 20| = |120 − 110| = 10°.'],

  ['a', 'Round table', `${table}Who sits opposite C?`, 'F', 'B', 'G', 'E', tableWhy],
  ['a', 'Round table', `${table}Who sits between A and C?`, 'E', 'H', 'F', 'G', tableWhy],
  ['a', 'Round table', `${table}Who is third to the left of D?`, 'B', 'C', 'F', 'A', `${tableWhy} From D that is G, F, then B.`],
  ['a', 'Floor puzzle', `${floors}Who lives on the top floor?`, 'J', 'M', 'N', 'L', floorsWhy],
  ['a', 'Floor puzzle', `${floors}Who lives on floor 4?`, 'N', 'M', 'L', 'K', floorsWhy],
  ['a', 'Truth and lies', 'Each person always tells the truth or always lies.\nA says, "B is a liar."\nB says, "A and C are the same type."\nWhat is C?', 'A liar', 'A truth-teller', 'It cannot be known', 'The statements contradict each other', 'If A is truthful, B lies, so C differs from A and is a liar. If A lies, B is truthful, so C is a liar like A. Both cases agree.'],
  ['a', 'Data sufficiency', 'Is the whole number n divisible by 12?\n(1) n is divisible by 6.\n(2) n is divisible by 4.\nWhat do you need?', 'Both statements together', 'Statement 1 alone', 'Statement 2 alone', 'Neither is enough, even together', '6 passes (1) and 4 passes (2), yet neither is divisible by 12. A number divisible by both 6 and 4 is divisible by 12.'],
  ['i', 'Painted cubes', 'A cube is painted on every face and cut into 64 equal small cubes. How many have exactly two painted faces?', '24', '8', '48', '12', 'There are 4 small cubes along each edge, so 12 × (4 − 2) = 24.'],
  ['i', 'Conditional logic', 'If it rains, the match is cancelled. Today the match was cancelled. What can you conclude about the rain?', 'Nothing certain', 'It rained', 'It did not rain', 'It rained yesterday', 'The match could be cancelled for another reason. Only "not cancelled" would tell you something: that it did not rain.'],
  ['a', 'Weighing', 'One of 27 identical-looking coins is heavier. What is the fewest balance weighings that always finds it?', '3', '4', '5', '13', 'Split into three equal groups each time: 27, 9, 3, 1. That is 3 weighings.'],
  ['i', 'Venn sets', 'Of 40 students, 25 drink tea, 20 drink coffee and 5 drink neither. How many drink both?', '10', '5', '15', '20', '40 − 5 = 35 drink at least one. 25 + 20 − 35 = 10.'],
  ['i', 'Calendars', '15 August 2026 was a Saturday. What day is 15 August 2027?', 'Sunday', 'Saturday', 'Monday', 'Friday', 'There is no 29 February between the dates, so the day moves on by one.'],
];
