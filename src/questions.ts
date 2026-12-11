// topic | level | question | correct answer | three wrong answers | reference
export const QUESTIONS = `OT|Easy|Who built the ark?|Noah|Moses|Abraham|David|Genesis 6:13-22
OT|Easy|Who was cast into the den of lions?|Daniel|Joseph|Jonah|Elisha|Daniel 6:16
OT|Easy|Who killed Goliath?|David|Saul|Jonathan|Samson|1 Samuel 17:50
OT|Medium|How many days did it rain in the flood?|Forty|Seven|Twelve|One hundred|Genesis 7:12
OT|Medium|Who led Israel after Moses?|Joshua|Aaron|Caleb|Gideon|Joshua 1:1-2
OT|Medium|Who went up to heaven by a whirlwind?|Elijah|Elisha|Isaiah|Samuel|2 Kings 2:11
OT|Hard|How old was Methuselah when he died?|969|930|950|777|Genesis 5:27
OT|Hard|Which king of Salem blessed Abram?|Melchizedek|Abimelech|Adonizedek|Balak|Genesis 14:18-19
OT|Hard|Which left-handed judge killed King Eglon?|Ehud|Othniel|Shamgar|Barak|Judges 3:15-22
Jesus|Easy|Where was Jesus born?|Bethlehem|Nazareth|Jerusalem|Capernaum|Matthew 2:1
Jesus|Easy|Who baptised Jesus?|John|Peter|Andrew|James|Matthew 3:13
Jesus|Easy|How many loaves fed the five thousand?|Five|Two|Seven|Twelve|Matthew 14:17-21
Jesus|Medium|Where did Jesus turn water into wine?|Cana|Bethany|Jericho|Nain|John 2:1-11
Jesus|Medium|Who climbed a sycamore tree to see Jesus?|Zacchaeus|Bartimaeus|Matthew|Jairus|Luke 19:2-4
Jesus|Medium|How long had Lazarus been dead?|Four days|One day|Three days|Seven days|John 11:39
Jesus|Hard|Whose ear did Peter cut off?|Malchus|Caiaphas|Barabbas|Cornelius|John 18:10
Jesus|Hard|Which Pharisee came to Jesus by night?|Nicodemus|Gamaliel|Simon|Joseph|John 3:1-2
Jesus|Hard|Who was made to carry the cross after Jesus?|Simon of Cyrene|Joseph of Arimathaea|John|Barnabas|Luke 23:26
Church|Easy|On what day was the Holy Ghost poured out?|Pentecost|Passover|The sabbath|Tabernacles|Acts 2:1-4
Church|Easy|On the road to which city was Saul converted?|Damascus|Jericho|Rome|Antioch|Acts 9:3-6
Church|Easy|Who was stoned while calling upon God?|Stephen|James|Philip|Silas|Acts 7:59
Church|Medium|Where were disciples first called Christians?|Antioch|Jerusalem|Ephesus|Corinth|Acts 11:26
Church|Medium|Who was chosen to replace Judas?|Matthias|Barsabas|Barnabas|Timothy|Acts 1:26
Church|Medium|In which city were Paul and Silas imprisoned and sang?|Philippi|Athens|Thessalonica|Berea|Acts 16:12-25
Church|Hard|Who fell from a window while Paul preached?|Eutychus|Tychicus|Trophimus|Aristarchus|Acts 20:9
Church|Hard|Which seller of purple believed?|Lydia|Dorcas|Priscilla|Phebe|Acts 16:14
Church|Hard|On which island was Paul after the shipwreck?|Melita|Cyprus|Crete|Patmos|Acts 28:1`.split("\n").map((l) => l.split("|"));
