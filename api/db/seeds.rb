# Demo content: `bin/rails db:seed`. Safe to run again, nothing is created twice.
# People, questions and answers are invented. Every account uses DEMO_PASSWORD.

DEMO_PASSWORD = "password123"

def seed_user(name)
  email = "#{name.downcase}@example.com"
  User.where(email: email).first || User.create!(email: email, name: name, password: DEMO_PASSWORD)
end

def seed_question(author:, title:, content:, place_name:, at:, asked:, answers: [], liked_by: [])
  return if Question.where(title: title).exists?

  latitude, longitude = at
  question = Question.create!(
    author: author, title: title, content: content, place_name: place_name,
    location: GeoPoint.new(latitude: latitude, longitude: longitude), created_at: asked.ago
  )
  answers.each_with_index do |(user, metres, text), index|
    question.answers.create!(
      author: user, content: text, distance_m: Answer.round_distance(metres.to_f),
      created_at: question.created_at + ((index + 1) * asked / (answers.size + 2))
    )
  end
  liked_by.each { |user| Like.add(user: user, question: question) }
end

amine, sara, youssef, lina, mehdi, nora = %w[Amine Sara Youssef Lina Mehdi Nora].map { |name| seed_user(name) }

# Casablanca
seed_question(
  author: amine, asked: 35.minutes, place_name: "Casa-Port station", at: [ 33.5990, -7.6120 ],
  title: "Is there somewhere to leave a suitcase for the afternoon?",
  content: "My train is at 19:00 and I would like to walk to the medina without dragging a 20 kg suitcase behind me. A locker, a shop, anything safe.",
  answers: [
    [ sara, 260, "Ask at the small hotels just across the avenue. Several of them keep luggage for a small fee even if you are not a guest." ],
    [ mehdi, 820, "Seconding the hotels. Go before 17:00, reception gets busy after that." ]
  ],
  liked_by: [ sara, lina, mehdi ]
)
seed_question(
  author: lina, asked: 3.hours, place_name: "Maârif", at: [ 33.5790, -7.6330 ],
  title: "Quiet café with good wifi to work for a few hours?",
  content: "I have two video calls this week and my apartment has no internet yet. Somewhere calm, with sockets, where staying three hours is not a problem.",
  answers: [
    [ youssef, 430, "Go upstairs in the cafés on the side streets rather than on the boulevard. Much calmer, and there are sockets along the wall." ]
  ],
  liked_by: [ amine, nora ]
)
seed_question(
  author: mehdi, asked: 6.hours, place_name: "Arab League Park", at: [ 33.5876, -7.6236 ],
  title: "Looking for people who run in the park before work",
  content: "I just moved here and I run around 6:30, two or three times a week, at an easy pace. Is there already a group?",
  answers: [
    [ lina, 700, "There are a few of us on Tuesdays and Thursdays, meeting at the main entrance at 6:30. Just come along." ],
    [ sara, 1_100, "Sundays too, a bit later. All levels." ]
  ],
  liked_by: [ youssef, sara ]
)
seed_question(
  author: nora, asked: 1.day, place_name: "Corniche Aïn Diab", at: [ 33.5930, -7.6690 ],
  title: "Best time to park near the Corniche on a weekend?",
  content: "Last Saturday I spent forty minutes driving in circles. When do you usually go, and is it better to leave the car further away?",
  answers: [],
  liked_by: [ amine ]
)
seed_question(
  author: youssef, asked: 2.days, place_name: "Old medina", at: [ 33.6032, -7.6190 ],
  title: "شكون كيعرف شي خياط مزيان قريب من هنا؟",
  content: "عندي جلابة خاصها تتقصر قبل العيد. بغيت شي واحد خدمتو نقية وما كيتعطلش.",
  answers: [
    [ nora, 350, "كاين واحد فالزنقة اللي مورا الجامع، خدمتو مزيانة وكيوجدها ف يومين." ]
  ],
  liked_by: [ lina ]
)

# Rabat and Salé
seed_question(
  author: sara, asked: 50.minutes, place_name: "Hassan Tower", at: [ 34.0241, -6.8229 ],
  title: "Where can I print two pages before noon?",
  content: "I need a signed copy of my rental contract today and I do not have a printer yet.",
  answers: [
    [ amine, 900, "There are copy shops on the streets around the university faculties. They print from a USB key or an email." ]
  ],
  liked_by: [ mehdi ]
)
seed_question(
  author: amine, asked: 5.hours, place_name: "Agdal", at: [ 34.0010, -6.8480 ],
  title: "Un dentiste qui prend les nouveaux patients cette semaine ?",
  content: "Je viens d'emménager dans le quartier et j'ai cassé un plombage. Pas d'urgence vitale, mais j'aimerais éviter d'attendre deux semaines.",
  answers: [],
  liked_by: [ nora, sara ]
)
seed_question(
  author: nora, asked: 3.days, place_name: "Salé tram stop", at: [ 34.0365, -6.8165 ],
  title: "Does the tram get crowded in the morning towards Rabat?",
  content: "I start a new job on Monday and need to be there at 8:30. Should I plan for an earlier tram?",
  answers: [
    [ youssef, 600, "Between 7:30 and 8:15 it is packed. Before 7:20 you can usually sit." ]
  ]
)

# Further away
seed_question(
  author: lina, asked: 4.days, place_name: "Guéliz", at: [ 31.6347, -8.0100 ],
  title: "Where do you buy a second-hand bike in Marrakech?",
  content: "City bike, nothing fancy, for a ten-minute commute. I would rather buy from a workshop that can also repair it.",
  answers: [ [ mehdi, 1_200, "The repair workshops outside the medina walls often have a few for sale. Test the brakes first." ] ],
  liked_by: [ amine, youssef ]
)
seed_question(
  author: mehdi, asked: 5.days, place_name: "Grand Socco", at: [ 35.7845, -5.8130 ],
  title: "Anyone up for a weekly board game evening in Tangier?",
  content: "I have about fifteen games and a big table, but only two players.",
  liked_by: [ lina ]
)

puts "Seeded #{User.count} people, #{Question.count} questions and #{Answer.count} answers."
