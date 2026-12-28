# Demo content for an empty database: `bin/rails db:seed`.
# People, questions and answers are invented, see demo.json. Every account uses DEMO_PASSWORD.

if User.exists?
  puts "The database already has people in it: nothing to seed."
  return
end

DEMO_PASSWORD = "password123"

demo = JSON.parse(File.read(File.join(__dir__, "demo.json")), symbolize_names: true)

people = demo[:people].to_h do |person|
  email = "#{person[:name].downcase}@example.com"
  [ person[:name], User.create!(**person, email: email, password: DEMO_PASSWORD) ]
end

demo[:questions].each do |item|
  age = item[:minutes_ago].minutes
  question = Question.create!(
    **item.slice(:title, :content, :place_name),
    author: people.fetch(item[:author]),
    location: GeoPoint.new(**item.slice(:latitude, :longitude)),
    created_at: age.ago
  )
  # Spread over the time since the question was asked.
  step = age / (item[:answers].size + 2)
  item[:answers].each.with_index(1) do |answer, index|
    question.answers.create!(
      author: people.fetch(answer[:author]), content: answer[:content],
      distance_m: Answer.round_distance(answer[:metres].to_f),
      created_at: question.created_at + (index * step)
    )
  end
  item[:liked_by].each { |name| Like.add(user: people.fetch(name), question: question) }
end

puts "Seeded #{User.count} people, #{Question.count} questions and #{Answer.count} answers."
