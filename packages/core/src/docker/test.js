let example1 = [1, 2, 3, 1]

let setOfExample1 = new Set(example1)

console.log(setOfExample1.size !== example1.length)



let example2 = [1, 2, 3, 4]

let setOfExample2 = new Set(example2)

console.log(setOfExample2.size !== example2.length)




function findFirstDuplicate(nums) {

let seen = new Set() 

for (let i = 0; i < nums.length; i++) {

if (seen.has(nums[i])) {

return nums[i];

}

seen.add(nums[i])

}

return null

}