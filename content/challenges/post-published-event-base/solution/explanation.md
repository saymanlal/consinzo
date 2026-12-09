# Explanation

1. **Sequential ids.** `postId = ++postCount;` increments first and then uses the new value, so the first post is id 1 and id 0 is never handed out. That makes `authorOf(0) == address(0)` a safe "no such post" signal.
2. **Recording the author.** `authorOf[postId] = msg.sender;` stores only a 20-byte address per post. Other contracts cannot read events, so this small record lets them check who wrote a post. Using `msg.sender` (not `tx.origin` or an argument) means nobody can post in someone else's name.
3. **Emitting the event.** `emit PostPublished(postId, msg.sender, text);` writes the post to the transaction log. `postId` and `author` are `indexed`, so apps can filter "post #42" or "all posts by Alice". The `text` is left un-indexed so its full value is kept in the log data.
4. **Why the text is not stored.** Logs cost far less gas than storage. A feed reads posts from logs, so copying the text into storage would only make every post more expensive.
5. **Returning the id.** The named return `postId` is set on the first line and returned automatically, so callers (and other contracts) get the id without searching logs.
