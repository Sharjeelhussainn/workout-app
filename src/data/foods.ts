// Quick-tap foods. Values are approximate per serving; you can edit or add your own in the app.

export interface Food {
  id: string
  name: string
  serving: string
  kcal: number
  protein: number
  group: 'Breakfast' | 'Lunch' | 'Dinner' | 'Eating out' | 'Snacks & drinks'
  custom?: boolean
}

export const DEFAULT_FOODS: Food[] = [
  { id: 'omelette-2', name: '2-egg omelette', serving: '2 eggs', kcal: 180, protein: 12, group: 'Breakfast' },
  { id: 'omelette-3', name: '3-egg omelette', serving: '3 eggs', kcal: 270, protein: 18, group: 'Breakfast' },
  { id: 'bran-bread', name: 'Bran bread', serving: '1 slice', kcal: 80, protein: 4, group: 'Breakfast' },
  { id: 'paratha', name: 'Paratha', serving: '1', kcal: 300, protein: 6, group: 'Breakfast' },
  { id: 'half-fry', name: 'Half-fry egg', serving: '1 egg', kcal: 90, protein: 6, group: 'Breakfast' },
  { id: 'tea', name: 'Chai with milk', serving: '1 cup', kcal: 60, protein: 2, group: 'Breakfast' },
  { id: 'milk', name: 'Milk', serving: '1 glass (250 ml)', kcal: 150, protein: 8, group: 'Breakfast' },
  { id: 'dahi', name: 'Dahi', serving: '1 bowl (250 g)', kcal: 150, protein: 9, group: 'Breakfast' },

  { id: 'chicken-sandwich', name: 'Chicken sandwich', serving: '150 g chicken, cheese, sauce', kcal: 550, protein: 50, group: 'Lunch' },
  { id: 'chicken-sandwich-light', name: 'Chicken sandwich, light sauce', serving: '150 g chicken, mustard/ketchup', kcal: 450, protein: 50, group: 'Lunch' },
  { id: 'tikka-leg', name: 'Chicken tikka', serving: '1 leg piece', kcal: 250, protein: 25, group: 'Lunch' },

  { id: 'chicken-salan', name: 'Chicken salan', serving: '1 bowl', kcal: 350, protein: 30, group: 'Dinner' },
  { id: 'biryani', name: 'Chicken biryani', serving: '1 plate', kcal: 700, protein: 30, group: 'Dinner' },
  { id: 'seekh-kebab', name: 'Seekh kebab', serving: '1 piece', kcal: 120, protein: 9, group: 'Dinner' },
  { id: 'roti', name: 'Roti', serving: '1', kcal: 120, protein: 4, group: 'Dinner' },
  { id: 'rice', name: 'Rice', serving: '1 plate', kcal: 250, protein: 5, group: 'Dinner' },
  { id: 'daal', name: 'Daal', serving: '1 bowl', kcal: 200, protein: 11, group: 'Dinner' },
  { id: 'chana', name: 'Chana', serving: '1 bowl', kcal: 250, protein: 12, group: 'Dinner' },
  { id: 'raita', name: 'Raita', serving: '1 bowl', kcal: 80, protein: 4, group: 'Dinner' },
  { id: 'salad', name: 'Salad', serving: '1 plate', kcal: 50, protein: 1, group: 'Dinner' },
  { id: 'beef-mutton', name: 'Beef or mutton (cooked)', serving: '100 g', kcal: 250, protein: 25, group: 'Dinner' },

  { id: 'karahi', name: 'Chicken karahi', serving: '1 portion', kcal: 450, protein: 40, group: 'Eating out' },
  { id: 'bbq-chicken', name: 'BBQ chicken', serving: '1 piece', kcal: 300, protein: 35, group: 'Eating out' },
  { id: 'chicken-burger', name: 'Chicken burger', serving: '1, single patty', kcal: 550, protein: 28, group: 'Eating out' },
  { id: 'zinger', name: 'Zinger burger', serving: '1', kcal: 600, protein: 27, group: 'Eating out' },
  { id: 'fries', name: 'Fries', serving: 'regular', kcal: 350, protein: 4, group: 'Eating out' },
  { id: 'pizza', name: 'Pizza', serving: '1 slice', kcal: 280, protein: 12, group: 'Eating out' },
  { id: 'shawarma', name: 'Chicken shawarma', serving: '1', kcal: 500, protein: 28, group: 'Eating out' },

  { id: 'banana', name: 'Banana', serving: '1', kcal: 105, protein: 1, group: 'Snacks & drinks' },
  { id: 'apple', name: 'Apple', serving: '1', kcal: 95, protein: 0, group: 'Snacks & drinks' },
  { id: 'guava', name: 'Guava', serving: '1', kcal: 70, protein: 3, group: 'Snacks & drinks' },
  { id: 'orange', name: 'Orange', serving: '1', kcal: 60, protein: 1, group: 'Snacks & drinks' },
  { id: 'whey', name: 'Whey protein', serving: '1 scoop', kcal: 120, protein: 24, group: 'Snacks & drinks' },
  { id: 'diet-coke', name: 'Diet Coke', serving: '1 can', kcal: 0, protein: 0, group: 'Snacks & drinks' },
  { id: 'samosa', name: 'Samosa', serving: '1', kcal: 250, protein: 4, group: 'Snacks & drinks' },
]

export const CHECKLIST = [
  { id: 'p-breakfast', label: 'Protein at breakfast', hint: '3 eggs, or eggs + milk/dahi' },
  { id: 'p-lunch', label: 'Protein at lunch', hint: 'Chicken sandwich or tikka' },
  { id: 'p-dinner', label: 'Protein at dinner', hint: 'Full portion of chicken or meat' },
  { id: 'fruit', label: '1 fruit', hint: 'Banana, apple, orange or guava' },
  { id: 'water', label: '2.5–3 L water', hint: 'Extra litre on football day' },
  { id: 'steps', label: '8,000+ steps', hint: 'Walk after lunch' },
  { id: 'treat', label: 'Max 1 treat meal', hint: 'Single patty, regular fries' },
  { id: 'sleep', label: 'In bed for 7+ hours', hint: 'Phone off 30 min before' },
]
